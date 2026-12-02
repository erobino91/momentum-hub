import { createClient } from "@/lib/supabase/server";
import { gerarPdfContrato, type ContratoPdf } from "@/lib/contrato-pdf";

export const dynamic = "force-dynamic";

/** Prévia do contrato em PDF, só para a agência. Sem dados do cliente, sai com linhas em branco. */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const supabase = createClient();
  const { data: ehAgencia } = await supabase.rpc("is_agency");
  if (!ehAgencia) return new Response("Não autorizado", { status: 403 });

  const { data: c } = await supabase
    .from("contratos")
    .select(
      "nome, servicos, inicio, prazo_meses, dia_vencimento, forma_pagamento, valores, multa, condicoes, cnpj, razao_social, nome_fantasia, endereco, representante_nome, representante_cpf, whatsapp, email",
    )
    .eq("id", params.id)
    .maybeSingle<ContratoPdf & { nome: string }>();
  if (!c) return new Response("Contrato não encontrado", { status: 404 });

  const pdf = await gerarPdfContrato(c);
  const arquivo = `contrato-${c.nome.normalize("NFD").replace(/[^\w]+/g, "-").toLowerCase()}.pdf`;
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${arquivo}"`,
      "Cache-Control": "no-store",
    },
  });
}
