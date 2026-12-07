import { clienteSecreto } from "@/lib/supabase/secreto";
import { baixarAssinado, lerEventoAssinafy, webhookValido } from "@/lib/assinafy";
import { criarClienteDoContrato } from "@/lib/contrato-cliente";

export const dynamic = "force-dynamic";

/**
 * Volta do Assinafy. Assinado (`document_ready`) → guarda o PDF certificado no
 * bucket privado `contratos`, marca o contrato e cria o cliente no portal
 * (empresa, módulos, cobrança); recusado → marca recusado.
 *
 * Resposta: 401 sem assinatura válida; 500 quando a gravação falha (o Assinafy
 * tenta de novo até 6 vezes); 200 no resto — evento que não interessa também,
 * senão ele conta como falha e pausa o endpoint.
 */
export async function POST(req: Request) {
  const corpo = await req.text();
  const ok = webhookValido(
    corpo,
    {
      id: req.headers.get("webhook-id"),
      timestamp: req.headers.get("webhook-timestamp"),
      assinatura: req.headers.get("webhook-signature"),
    },
    process.env.ASSINAFY_WEBHOOK_SECRET ?? "",
  );
  if (!ok) return new Response("assinatura inválida", { status: 401 });

  let evento;
  try {
    evento = lerEventoAssinafy(JSON.parse(corpo));
  } catch {
    return new Response("ok");
  }
  if (!evento) return new Response("ok");

  const db = clienteSecreto();
  const { data: c } = await db
    .from("contratos")
    .select("id, status, org_id")
    .eq("assinafy_document_id", evento.documentId)
    .maybeSingle<{ id: string; status: string; org_id: string | null }>();
  // Documento que não é contrato do hub (subido à mão no painel): nada a fazer.
  if (!c || (c.status === "assinado" && c.org_id)) return new Response("ok");

  try {
    if (evento.tipo === "assinado" && c.status !== "assinado") {
      const pdf = await baixarAssinado(evento.documentId);
      const up = await db.storage
        .from("contratos")
        .upload(`${c.id}.pdf`, pdf, { contentType: "application/pdf", upsert: true });
      if (up.error) throw up.error;
      const { error } = await db
        .from("contratos")
        .update({ status: "assinado", assinado_em: new Date().toISOString() })
        .eq("id", c.id);
      if (error) throw error;
    }
    if (evento.tipo === "assinado") {
      // Falhou aqui? 500: o Assinafy repete o aviso e a volta recomeça deste ponto.
      await criarClienteDoContrato(db, c.id).catch(async (e) => {
        await db.from("contratos").update({ erro_envio: `Empresa não criada: ${(e as Error).message}` }).eq("id", c.id);
        throw e;
      });
    } else {
      const { error } = await db
        .from("contratos")
        .update({ status: "recusado" })
        .eq("id", c.id)
        .eq("status", "enviado");
      if (error) throw error;
    }
  } catch (e) {
    console.error("assinafy webhook", (e as Error).message);
    return new Response("erro", { status: 500 });
  }
  return new Response("ok");
}
