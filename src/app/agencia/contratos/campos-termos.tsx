import { AreaTexto, Campo, Entrada, Selecao, opcaoEstilo } from "@/components/ui";
import { SERVICOS, type Faixa } from "@/lib/contrato";

/** O que vem preenchido: vazio no contrato novo, as condições atuais no aditivo. */
export type PadraoTermos = {
  servicos: Record<string, string>;
  valores: Faixa[];
  prazo_meses: number;
  dia_vencimento: number;
  forma_pagamento: string;
  multa: string;
  condicoes: string | null;
};

const reais = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * Os campos do Anexo I, iguais no contrato novo e no termo aditivo. `rotuloInicio`
 * muda o sentido da data: começo dos serviços ou a partir de quando o aditivo vale.
 */
export function CamposTermos({
  padrao,
  rotuloInicio,
  ajudaInicio,
}: {
  padrao?: PadraoTermos;
  rotuloInicio: string;
  ajudaInicio?: string;
}) {
  // Escalonado: a primeira faixa é o valor inicial, a última é o cheio.
  const faixas = padrao?.valores ?? [];
  const cheio = faixas.at(-1);
  const inicial = faixas.length > 1 ? faixas[0] : undefined;

  return (
    <>
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1.5 text-xs font-semibold text-muted">Serviços incluídos *</legend>
        {SERVICOS.map((s) => (
          <div key={s.chave} className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="flex min-h-10 flex-1 items-center gap-2.5 text-sm">
              <input
                type="checkbox"
                name={`servico_${s.chave}`}
                defaultChecked={padrao ? s.chave in padrao.servicos : false}
                className="h-4 w-4 accent-brand"
              />
              {s.titulo}
            </label>
            {"detalhe" in s ? (
              <Entrada
                name={`detalhe_${s.chave}`}
                placeholder={s.detalhe}
                defaultValue={padrao?.servicos[s.chave] ?? ""}
                className="sm:max-w-64"
                aria-label={`${s.titulo}: ${s.detalhe}`}
              />
            ) : null}
          </div>
        ))}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-3">
        <Campo rotulo="Valor mensal (R$)" ajuda="O valor cheio." obrigatorio>
          <Entrada name="valor" inputMode="decimal" required placeholder="1.500,00" defaultValue={cheio ? reais(cheio.valor) : ""} />
        </Campo>
        <Campo rotulo="Valor inicial (R$)" ajuda="Opcional: valor de entrada, antes do cheio.">
          <Entrada name="valor_inicial" inputMode="decimal" placeholder="800,00" defaultValue={inicial ? reais(inicial.valor) : ""} />
        </Campo>
        <Campo rotulo="Por quantos meses" ajuda="Só com valor inicial.">
          <Entrada name="meses_iniciais" type="number" min={1} max={36} placeholder="3" defaultValue={inicial?.meses ?? ""} />
        </Campo>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Campo rotulo={rotuloInicio} ajuda={ajudaInicio} obrigatorio>
          <Entrada name="inicio" type="date" required />
        </Campo>
        <Campo rotulo="Prazo (meses)" obrigatorio>
          <Entrada name="prazo_meses" type="number" min={1} max={36} defaultValue={padrao?.prazo_meses ?? 3} required />
        </Campo>
        <Campo rotulo="Dia do vencimento" obrigatorio>
          <Entrada name="dia_vencimento" type="number" min={1} max={31} defaultValue={padrao?.dia_vencimento} required />
        </Campo>
        <Campo rotulo="Forma de pagamento">
          <Selecao name="forma_pagamento" defaultValue={padrao?.forma_pagamento ?? "pix"}>
            <option className={opcaoEstilo} value="pix">PIX</option>
            <option className={opcaoEstilo} value="boleto">Boleto</option>
            <option className={opcaoEstilo} value="cartao">Cartão</option>
          </Selecao>
        </Campo>
      </div>

      <Campo rotulo="Multa por sair antes do fim do período">
        <Entrada name="multa" defaultValue={padrao?.multa ?? "1 (uma) mensalidade vigente"} />
      </Campo>
      <Campo rotulo="Condições especiais" ajuda="Carência, cortesia, o que mais foi combinado. Opcional.">
        <AreaTexto name="condicoes" rows={3} defaultValue={padrao?.condicoes ?? ""} />
      </Campo>
    </>
  );
}
