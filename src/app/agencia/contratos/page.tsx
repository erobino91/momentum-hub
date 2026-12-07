import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AgenciaShell } from "@/components/shell";
import { CopiarLink } from "@/components/agencia/copiar-link";
import {
  AreaTexto,
  Aviso,
  BotaoEnviar,
  Campo,
  Cartao,
  Entrada,
  Selecao,
  Selo,
  Tabela,
  Vazio,
  botaoEstilo,
  opcaoEstilo,
  tdEstilo,
  thEstilo,
  type TomSelo,
} from "@/components/ui";
import { SERVICOS, descreverValores, type Faixa } from "@/lib/contrato";
import { cancelarContrato, criarContrato, criarEmpresaDoContrato, reenviarContrato } from "./actions";

export const metadata = { title: "Contratos" };
export const dynamic = "force-dynamic";

type Linha = {
  id: string;
  token: string;
  status: string;
  nome: string;
  razao_social: string | null;
  valores: Faixa[];
  inicio: string;
  created_at: string;
  erro_envio: string | null;
  org_id: string | null;
};

const STATUS: Record<string, { rotulo: string; tom: TomSelo }> = {
  aguardando_cliente: { rotulo: "Aguardando cliente", tom: "atencao" },
  preenchido: { rotulo: "Dados preenchidos", tom: "atencao" },
  enviado: { rotulo: "Em assinatura", tom: "atencao" },
  assinado: { rotulo: "Assinado", tom: "pronto" },
  recusado: { rotulo: "Recusado", tom: "erro" },
  cancelado: { rotulo: "Cancelado", tom: "neutro" },
};

const dataBR = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/");

export default async function ContratosPage({
  searchParams,
}: {
  searchParams: { erro?: string; novo?: string; ok?: string };
}) {
  const supabase = createClient();
  const { data: ehAgencia } = await supabase.rpc("is_agency");
  if (!ehAgencia) redirect("/");

  const { data } = await supabase
    .from("contratos")
    .select("id, token, status, nome, razao_social, valores, inicio, created_at, erro_envio, org_id")
    .order("created_at", { ascending: false })
    .returns<Linha[]>();
  const contratos = data ?? [];

  const h = headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "portal.mmtdigital.com.br";
  const proto = h.get("x-forwarded-proto") ?? "https";
  const link = (token: string) => `${proto}://${host}/c/${token}`;
  const novo = contratos.find((c) => c.id === searchParams.novo);

  return (
    <AgenciaShell secao="contratos" migalha={[{ rotulo: "Contratos" }]} titulo="Contratos">
      <div className="flex flex-col gap-6">
        {searchParams.erro ? <Aviso tom="erro">{searchParams.erro}</Aviso> : null}
        {novo ? (
          <Aviso tom="ok">
            <span className="flex flex-wrap items-center gap-3">
              Contrato de {novo.nome} criado. Mande o link para o cliente preencher os dados.
              <CopiarLink url={link(novo.token)} />
            </span>
          </Aviso>
        ) : null}

        <Cartao titulo="Contratos" descricao="O cliente preenche os dados pelo link; o contrato é montado com o que foi combinado.">
          {contratos.length ? (
            <Tabela>
              <thead>
                <tr>
                  <th className={thEstilo}>Cliente</th>
                  <th className={thEstilo}>Valor</th>
                  <th className={thEstilo}>Início</th>
                  <th className={thEstilo}>Situação</th>
                  <th className={thEstilo} />
                </tr>
              </thead>
              <tbody>
                {contratos.map((c) => {
                  const s = STATUS[c.status] ?? STATUS.cancelado;
                  const aberto = c.status === "aguardando_cliente" || c.status === "preenchido";
                  return (
                    <tr key={c.id}>
                      <td className={tdEstilo}>
                        <span className="block font-semibold">{c.nome}</span>
                        {c.razao_social ? (
                          <span className="block text-xs text-dim">{c.razao_social}</span>
                        ) : null}
                      </td>
                      <td className={tdEstilo}>{descreverValores(c.valores)}</td>
                      <td className={tdEstilo}>{dataBR(c.inicio)}</td>
                      <td className={tdEstilo}>
                        <Selo tom={s.tom}>{s.rotulo}</Selo>
                        {(c.status === "preenchido" || c.status === "assinado") && c.erro_envio && !c.org_id ? (
                          <span className="mt-1 block text-xs text-danger">
                            {c.status === "preenchido" ? `Envio falhou: ${c.erro_envio}` : c.erro_envio}
                          </span>
                        ) : null}
                      </td>
                      <td className={`${tdEstilo} text-right`}>
                        <span className="inline-flex items-center gap-2">
                          <a
                            href={`/agencia/contratos/${c.id}/pdf`}
                            target="_blank"
                            rel="noreferrer"
                            className={botaoEstilo("secundario", "sm")}
                          >
                            Ver PDF
                          </a>
                          {c.org_id ? (
                            <a href={`/agencia/${c.org_id}`} className={botaoEstilo("secundario", "sm")}>
                              Abrir empresa
                            </a>
                          ) : c.status === "assinado" && c.erro_envio ? (
                            <form action={criarEmpresaDoContrato}>
                              <input type="hidden" name="id" value={c.id} />
                              <BotaoEnviar tamanho="sm" pendente="Criando…">
                                Criar empresa
                              </BotaoEnviar>
                            </form>
                          ) : null}
                        {aberto ? (
                          <span className="inline-flex items-center gap-2">
                            {c.status === "aguardando_cliente" ? (
                              <CopiarLink url={link(c.token)} />
                            ) : (
                              <form action={reenviarContrato}>
                                <input type="hidden" name="id" value={c.id} />
                                <BotaoEnviar tamanho="sm" pendente="Enviando…">
                                  Enviar para assinatura
                                </BotaoEnviar>
                              </form>
                            )}
                            <form action={cancelarContrato}>
                              <input type="hidden" name="id" value={c.id} />
                              <BotaoEnviar variante="secundario" tamanho="sm" pendente="Cancelando…">
                                Cancelar
                              </BotaoEnviar>
                            </form>
                          </span>
                        ) : null}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Tabela>
          ) : (
            <Vazio titulo="Nenhum contrato ainda" descricao="Fechou com um cliente? Preencha o que foi combinado abaixo e mande o link." />
          )}
        </Cartao>

        <Cartao titulo="Novo contrato" descricao="O que foi combinado na negociação. Vira o Anexo I do contrato.">
          <form action={criarContrato} className="flex flex-col gap-5">
            <Campo rotulo="Cliente" ajuda="Como vocês chamam o cliente. A razão social vem da Receita quando ele preencher." obrigatorio>
              <Entrada name="nome" required placeholder="Ex.: Gironda's Burger" />
            </Campo>

            <fieldset className="flex flex-col gap-3">
              <legend className="mb-1.5 text-xs font-semibold text-muted">Serviços incluídos *</legend>
              {SERVICOS.map((s) => (
                <div key={s.chave} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <label className="flex min-h-10 flex-1 items-center gap-2.5 text-sm">
                    <input type="checkbox" name={`servico_${s.chave}`} className="h-4 w-4 accent-brand" />
                    {s.titulo}
                  </label>
                  {"detalhe" in s ? (
                    <Entrada name={`detalhe_${s.chave}`} placeholder={s.detalhe} className="sm:max-w-64" aria-label={`${s.titulo}: ${s.detalhe}`} />
                  ) : null}
                </div>
              ))}
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-3">
              <Campo rotulo="Valor mensal (R$)" ajuda="O valor cheio." obrigatorio>
                <Entrada name="valor" inputMode="decimal" required placeholder="1.500,00" />
              </Campo>
              <Campo rotulo="Valor inicial (R$)" ajuda="Opcional: valor de entrada, antes do cheio.">
                <Entrada name="valor_inicial" inputMode="decimal" placeholder="800,00" />
              </Campo>
              <Campo rotulo="Por quantos meses" ajuda="Só com valor inicial.">
                <Entrada name="meses_iniciais" type="number" min={1} max={36} placeholder="3" />
              </Campo>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <Campo rotulo="Início" obrigatorio>
                <Entrada name="inicio" type="date" required />
              </Campo>
              <Campo rotulo="Prazo (meses)" obrigatorio>
                <Entrada name="prazo_meses" type="number" min={1} max={36} defaultValue={3} required />
              </Campo>
              <Campo rotulo="Dia do vencimento" obrigatorio>
                <Entrada name="dia_vencimento" type="number" min={1} max={31} required />
              </Campo>
              <Campo rotulo="Forma de pagamento">
                <Selecao name="forma_pagamento" defaultValue="pix">
                  <option className={opcaoEstilo} value="pix">PIX</option>
                  <option className={opcaoEstilo} value="boleto">Boleto</option>
                  <option className={opcaoEstilo} value="cartao">Cartão</option>
                </Selecao>
              </Campo>
            </div>

            <Campo rotulo="Multa por sair antes do fim do período">
              <Entrada name="multa" defaultValue="1 (uma) mensalidade vigente" />
            </Campo>
            <Campo rotulo="Condições especiais" ajuda="Carência, cortesia, o que mais foi combinado. Opcional.">
              <AreaTexto name="condicoes" rows={3} />
            </Campo>

            <div>
              <BotaoEnviar pendente="Criando…">Criar contrato e gerar link</BotaoEnviar>
            </div>
          </form>
        </Cartao>
      </div>
    </AgenciaShell>
  );
}
