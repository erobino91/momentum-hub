import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AgenciaShell } from "@/components/shell";
import { Aviso, BotaoEnviar, Cartao } from "@/components/ui";
import { descreverValores, servicosMarcados, type Faixa } from "@/lib/contrato";
import { CamposTermos } from "../../campos-termos";
import { criarAditivo } from "../../actions";

export const metadata = { title: "Termo aditivo" };
export const dynamic = "force-dynamic";

/**
 * Termo aditivo a partir de um contrato assinado: o formulário vem com as
 * condições de hoje; muda-se o que foi renegociado e a data em que passa a valer.
 */
export default async function AditivoPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { erro?: string };
}) {
  const supabase = createClient();
  const { data: ehAgencia } = await supabase.rpc("is_agency");
  if (!ehAgencia) redirect("/");

  const { data: o } = await supabase
    .from("contratos")
    .select("id, nome, status, org_id, razao_social, servicos, valores, prazo_meses, dia_vencimento, forma_pagamento, multa, condicoes")
    .eq("id", params.id)
    .maybeSingle<{
      id: string; nome: string; status: string; org_id: string | null; razao_social: string | null;
      servicos: string[]; valores: Faixa[]; prazo_meses: number; dia_vencimento: number;
      forma_pagamento: string; multa: string; condicoes: string | null;
    }>();
  if (!o || o.status !== "assinado" || !o.org_id) notFound();

  return (
    <AgenciaShell
      secao="contratos"
      migalha={[{ rotulo: "Contratos", href: "/agencia/contratos" }, { rotulo: o.nome }]}
      titulo="Termo aditivo"
    >
      <div className="flex flex-col gap-6">
        {searchParams.erro ? <Aviso tom="erro">{searchParams.erro}</Aviso> : null}
        <Cartao
          titulo={`Aditivo ao contrato de ${o.nome}`}
          descricao={`Hoje: ${descreverValores(o.valores)}, vencimento dia ${o.dia_vencimento}. Mude o que foi renegociado. O aditivo vai direto para o cliente assinar pelo Assinafy; quando os dois assinarem, a cobrança é atualizada sozinha.`}
        >
          <form action={criarAditivo} className="flex flex-col gap-5">
            <input type="hidden" name="origem_id" value={o.id} />
            <CamposTermos
              rotuloInicio="Vale a partir de"
              ajudaInicio="Do mês desta data em diante. Cobrança já gerada não muda."
              padrao={{ ...o, servicos: servicosMarcados(o.servicos) }}
            />
            <div>
              <BotaoEnviar pendente="Enviando…">Criar aditivo e enviar para assinatura</BotaoEnviar>
            </div>
          </form>
        </Cartao>
      </div>
    </AgenciaShell>
  );
}
