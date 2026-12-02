import { notFound } from "next/navigation";
import { clienteSecreto } from "@/lib/supabase/secreto";
import { Aviso, BotaoEnviar, Campo, Cartao, Entrada } from "@/components/ui";
import { descreverValores, type Faixa } from "@/lib/contrato";
import { buscarEmpresa, confirmarDados, trocarEmpresa } from "./actions";

export const dynamic = "force-dynamic";

// O token está na URL: fora do Google e sem ir no Referer de link nenhum.
export const metadata = {
  title: "Contrato — Momentum Digital",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

type Contrato = {
  status: string;
  nome: string;
  servicos: string[];
  inicio: string;
  prazo_meses: number;
  dia_vencimento: number;
  forma_pagamento: string;
  valores: Faixa[];
  condicoes: string | null;
  cnpj: string | null;
  razao_social: string | null;
  endereco: string | null;
  email: string | null;
};

const FORMA: Record<string, string> = { pix: "PIX", boleto: "Boleto", cartao: "Cartão" };
const dataBR = (iso: string) => iso.split("-").reverse().join("/");
const cnpjBR = (c: string) => c.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");

/**
 * O link que a agência manda depois do "fechou": o cliente confere o combinado
 * e preenche os dados da empresa e de quem assina. Sem login.
 */
export default async function ContratoClientePage({
  params,
  searchParams,
}: {
  params: { token: string };
  searchParams: { erro?: string };
}) {
  const { data: c } = await clienteSecreto()
    .from("contratos")
    .select(
      "status, nome, servicos, inicio, prazo_meses, dia_vencimento, forma_pagamento, valores, condicoes, cnpj, razao_social, endereco, email",
    )
    .eq("token", params.token)
    .maybeSingle<Contrato>();
  // Token errado ou contrato cancelado: 404, sem dizer se existe.
  if (!c || c.status === "cancelado") notFound();

  const token = params.token;

  return (
    <div className="min-h-screen">
      <div className="border-b border-line bg-surface-1">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-2.5 px-4 py-3">
          <span
            aria-hidden
            className="grid h-7 w-7 flex-none place-items-center rounded-lg bg-brand text-sm font-extrabold tracking-tighter text-white"
          >
            M
          </span>
          <span className="text-sm font-bold tracking-tight">Momentum Digital</span>
        </div>
      </div>

      <main className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-6">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Contrato de marketing digital</h1>
          <p className="mt-1 text-sm text-muted">{c.nome}</p>
        </div>

        {c.status === "assinado" ? (
          <Aviso tom="ok">Contrato assinado. Obrigado! A cópia assinada foi para o seu e-mail.</Aviso>
        ) : c.status !== "aguardando_cliente" ? (
          <Aviso tom="ok">
            Recebemos seus dados. O contrato para assinatura chega no e-mail {c.email}.
          </Aviso>
        ) : null}

        {searchParams.erro ? <Aviso tom="erro">{searchParams.erro}</Aviso> : null}

        <Cartao titulo="O que foi combinado">
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold text-muted">Valor mensal</dt>
              <dd className="mt-0.5">{descreverValores(c.valores)}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted">Início</dt>
              <dd className="mt-0.5">{dataBR(c.inicio)}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted">Prazo</dt>
              <dd className="mt-0.5">
                {c.prazo_meses} {c.prazo_meses === 1 ? "mês" : "meses"}, renovável
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted">Vencimento</dt>
              <dd className="mt-0.5">Todo dia {c.dia_vencimento}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted">Pagamento</dt>
              <dd className="mt-0.5">{FORMA[c.forma_pagamento] ?? c.forma_pagamento}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold text-muted">Serviços</dt>
              <dd className="mt-1">
                <ul className="list-disc space-y-1 pl-5">
                  {c.servicos.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </dd>
            </div>
            {c.condicoes ? (
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold text-muted">Condições especiais</dt>
                <dd className="mt-0.5 whitespace-pre-line">{c.condicoes}</dd>
              </div>
            ) : null}
          </dl>
        </Cartao>

        {c.status === "aguardando_cliente" ? (
          !c.cnpj ? (
            <Cartao titulo="1. Sua empresa" descricao="Digite o CNPJ: os dados vêm da Receita Federal.">
              <form action={buscarEmpresa} className="flex flex-col gap-4 sm:flex-row sm:items-end">
                <input type="hidden" name="token" value={token} />
                <Campo rotulo="CNPJ" className="flex-1" obrigatorio>
                  <Entrada name="cnpj" inputMode="numeric" autoComplete="off" required placeholder="00.000.000/0000-00" />
                </Campo>
                <BotaoEnviar pendente="Buscando…">Buscar</BotaoEnviar>
              </form>
            </Cartao>
          ) : (
            <>
              <Cartao
                titulo="1. Sua empresa"
                acao={
                  <form action={trocarEmpresa}>
                    <input type="hidden" name="token" value={token} />
                    <BotaoEnviar variante="fantasma" tamanho="sm" pendente="…">
                      Não é esta
                    </BotaoEnviar>
                  </form>
                }
              >
                <p className="text-sm font-semibold">{c.razao_social}</p>
                <p className="mt-1 text-sm text-muted">CNPJ {cnpjBR(c.cnpj)}</p>
              </Cartao>

              <Cartao titulo="2. Endereço e quem assina" descricao="O representante da empresa. O contrato chega no e-mail abaixo para assinar.">
                <form action={confirmarDados} className="flex flex-col gap-4">
                  <input type="hidden" name="token" value={token} />
                  <Campo rotulo="Endereço da empresa" ajuda="Veio da Receita. Confira e complete rua e número se faltar." obrigatorio>
                    <Entrada name="endereco" autoComplete="street-address" required defaultValue={c.endereco ?? ""} />
                  </Campo>
                  <Campo rotulo="Nome completo de quem assina" obrigatorio>
                    <Entrada name="representante_nome" autoComplete="name" required />
                  </Campo>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Campo rotulo="CPF" obrigatorio>
                      <Entrada name="representante_cpf" inputMode="numeric" autoComplete="off" required placeholder="000.000.000-00" />
                    </Campo>
                    <Campo rotulo="WhatsApp" ajuda="Com DDD." obrigatorio>
                      <Entrada name="whatsapp" type="tel" autoComplete="tel" required placeholder="(11) 90000-0000" />
                    </Campo>
                  </div>
                  <Campo rotulo="E-mail" ajuda="Onde o contrato chega para assinatura." obrigatorio>
                    <Entrada name="email" type="email" autoComplete="email" required />
                  </Campo>
                  <div>
                    <BotaoEnviar pendente="Enviando…">Confirmar dados</BotaoEnviar>
                  </div>
                </form>
              </Cartao>
            </>
          )
        ) : null}
      </main>
    </div>
  );
}
