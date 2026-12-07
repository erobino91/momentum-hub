import type { SupabaseClient } from "@supabase/supabase-js";
import { clienteSecreto } from "@/lib/supabase/secreto";
import { gerarPdfContrato, type ContratoPdf } from "@/lib/contrato-pdf";
import { CONTRATADA } from "@/lib/contrato-texto";
import { pedirAssinaturas, statusDocumento, subirDocumento } from "@/lib/assinafy";

/** Aditivo cita a data em que o contrato original foi assinado. */
export async function comOrigem<T extends { origem_id: string | null }>(db: SupabaseClient, c: T) {
  if (!c.origem_id) return { ...c, origem_assinado_em: null };
  const { data } = await db.from("contratos").select("assinado_em").eq("id", c.origem_id).maybeSingle();
  return { ...c, origem_assinado_em: (data?.assinado_em as string | null) ?? null };
}

/**
 * Contrato com dados preenchidos → Assinafy. Chamado quando o cliente confirma
 * os dados e pelo botão "Enviar para assinatura" da agência (reenvio).
 *
 * Retomável: o id do documento é gravado logo depois do upload, então uma volta
 * que caiu no meio não sobe o PDF de novo; e um pedido de assinatura repetido
 * (400) só conta como falha se o documento não estiver de fato em assinatura.
 */
export async function enviarParaAssinatura(id: string) {
  const db = clienteSecreto();
  const { data: c, error } = await db
    .from("contratos")
    .select(
      "id, nome, status, tipo, origem_id, assinafy_document_id, servicos, inicio, prazo_meses, dia_vencimento, forma_pagamento, valores, multa, condicoes, cnpj, razao_social, nome_fantasia, endereco, representante_nome, representante_cpf, whatsapp, email",
    )
    .eq("id", id)
    .maybeSingle<ContratoPdf & { id: string; nome: string; status: string; origem_id: string | null; assinafy_document_id: string | null }>();
  if (error) throw error;
  if (!c || c.status !== "preenchido") return { ok: false, erro: "Contrato não está pronto para envio." };

  try {
    let doc = c.assinafy_document_id;
    if (!doc) {
      const pdf = await gerarPdfContrato(await comOrigem(db, c));
      const arquivo = `${c.tipo === "aditivo" ? "Termo Aditivo" : "Contrato"} Momentum Digital - ${(c.razao_social ?? c.nome).replace(/[\/:*?"<>|]/g, "")}.pdf`;
      doc = await subirDocumento(new Uint8Array(pdf), arquivo);
      await db.from("contratos").update({ assinafy_document_id: doc }).eq("id", c.id);
    }

    try {
      await pedirAssinaturas(doc, [
        {
          nome: c.representante_nome!,
          email: c.email!,
          whatsapp: c.whatsapp ? `+55${c.whatsapp.replace(/^55(?=\d{10,11}$)/, "")}` : undefined,
          cpf: c.representante_cpf ?? undefined,
        },
        { nome: CONTRATADA.representante, email: CONTRATADA.email },
      ], c.tipo === "aditivo" ? "Termo aditivo ao contrato de marketing digital com a Momentum Digital." : undefined);
    } catch (e) {
      const st = await statusDocumento(doc).catch(() => null);
      if (st !== "pending_signature" && st !== "certificated") throw e;
    }

    await db.from("contratos").update({ status: "enviado", erro_envio: null }).eq("id", c.id);
    return { ok: true as const };
  } catch (e) {
    const erro = (e as Error).message;
    await db.from("contratos").update({ erro_envio: erro }).eq("id", c.id);
    return { ok: false as const, erro };
  }
}
