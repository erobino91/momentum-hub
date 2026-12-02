import { clienteSecreto } from "@/lib/supabase/secreto";
import { baixarAssinado, lerEventoAssinafy, webhookValido } from "@/lib/assinafy";

export const dynamic = "force-dynamic";

/**
 * Volta do Assinafy. Assinado (`document_ready`) → guarda o PDF certificado no
 * bucket privado `contratos` e marca o contrato; recusado → marca recusado.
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
    .select("id, status")
    .eq("assinafy_document_id", evento.documentId)
    .maybeSingle<{ id: string; status: string }>();
  // Documento que não é contrato do hub (subido à mão no painel): nada a fazer.
  if (!c || c.status === "assinado") return new Response("ok");

  try {
    if (evento.tipo === "assinado") {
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
