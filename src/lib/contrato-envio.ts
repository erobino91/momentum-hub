import { clienteSecreto } from "@/lib/supabase/secreto";
import { gerarPdfContrato, type ContratoPdf } from "@/lib/contrato-pdf";
import { CONTRATADA } from "@/lib/contrato-texto";
import { pedirAssinaturas, statusDocumento, subirDocumento } from "@/lib/assinafy";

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
      "id, nome, status, assinafy_document_id, servicos, inicio, prazo_meses, dia_vencimento, forma_pagamento, valores, multa, condicoes, cnpj, razao_social, nome_fantasia, endereco, representante_nome, representante_cpf, whatsapp, email",
    )
    .eq("id", id)
    .maybeSingle<ContratoPdf & { id: string; nome: string; status: string; assinafy_document_id: string | null }>();
  if (error) throw error;
  if (!c || c.status !== "preenchido") return { ok: false, erro: "Contrato não está pronto para envio." };

  try {
    let doc = c.assinafy_document_id;
    if (!doc) {
      const pdf = await gerarPdfContrato(c);
      const arquivo = `Contrato Momentum Digital - ${(c.razao_social ?? c.nome).replace(/[\/:*?"<>|]/g, "")}.pdf`;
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
      ]);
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
