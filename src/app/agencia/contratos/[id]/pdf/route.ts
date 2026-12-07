import { createClient } from "@/lib/supabase/server";
import { gerarPdfContrato, type ContratoPdf } from "@/lib/contrato-pdf";
import { clienteSecreto } from "@/lib/supabase/secreto";
import { comOrigem } from "@/lib/contrato-envio";

export const dynamic = "force-dynamic";

/**
 * O contrato em PDF, só para a agência: o assinado (do Assinafy, guardado no
 * bucket) quando houver; senão a prévia montada agora, com linhas em branco onde
 * o cliente ainda não preencheu.
 */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const supabase = createClient();
  const { data: ehAgencia } = await supabase.rpc("is_agency");
  if (!ehAgencia) return new Response("Não autorizado", { status: 403 });

  const { data: c } = await supabase
    .from("contratos")
    .select(
      "nome, status, tipo, origem_id, servicos, inicio, prazo_meses, dia_vencimento, forma_pagamento, valores, multa, condicoes, cnpj, razao_social, nome_fantasia, endereco, representante_nome, representante_cpf, whatsapp, email",
    )
    .eq("id", params.id)
    .maybeSingle<ContratoPdf & { nome: string; status: string; origem_id: string | null }>();
  if (!c) return new Response("Contrato não encontrado", { status: 404 });

  let pdf: Uint8Array | Buffer | null = null;
  if (c.status === "assinado") {
    const { data: blob } = await clienteSecreto().storage.from("contratos").download(`${params.id}.pdf`);
    if (blob) pdf = new Uint8Array(await blob.arrayBuffer());
  }
  pdf ??= await gerarPdfContrato(await comOrigem(supabase, c));
  const arquivo = `${c.tipo === "aditivo" ? "aditivo" : "contrato"}-${c.status === "assinado" ? "assinado-" : ""}${c.nome.normalize("NFD").replace(/[^\w]+/g, "-").toLowerCase()}.pdf`;
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${arquivo}"`,
      "Cache-Control": "no-store",
    },
  });
}
