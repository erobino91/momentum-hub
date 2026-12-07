"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirAgencia } from "@/lib/agencia";
import { paraNumero } from "@/lib/numero";
import { SERVICOS, erroFaixas, linhaServico, type Faixa } from "@/lib/contrato";
import { enviarParaAssinatura } from "@/lib/contrato-envio";
import { abrirOnboardingDoContrato, concluirAssinado } from "@/lib/contrato-cliente";
import { clienteSecreto } from "@/lib/supabase/secreto";

function voltar(params: Record<string, string>): never {
  revalidatePath("/agencia/contratos");
  redirect(`/agencia/contratos?${new URLSearchParams(params)}`);
}

const texto = (f: FormData, campo: string) => String(f.get(campo) ?? "").trim();

/**
 * Os termos do Anexo I, iguais no contrato novo e no aditivo. Devolve o erro em
 * português em vez de lançar, para cada ação voltar à sua própria tela.
 */
type Termos = {
  servicos: string[];
  inicio: string;
  prazo_meses: number;
  dia_vencimento: number;
  forma_pagamento: string;
  valores: Faixa[];
  multa: string;
  condicoes: string | null;
};

function lerTermos(f: FormData): { erro: string; termos?: undefined } | { erro?: undefined; termos: Termos } {
  const servicos = SERVICOS.filter((s) => f.get(`servico_${s.chave}`))
    .map((s) => linhaServico(s.chave, texto(f, `detalhe_${s.chave}`)))
    .filter((x): x is string => !!x);
  if (!servicos.length) return { erro: "Marque ao menos um serviço." };

  const inicio = texto(f, "inicio");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(inicio)) return { erro: "Informe a data." };

  const prazo = Number(f.get("prazo_meses"));
  const dia = Number(f.get("dia_vencimento"));
  if (!Number.isInteger(prazo) || prazo < 1 || prazo > 36) return { erro: "Prazo de 1 a 36 meses." };
  if (!Number.isInteger(dia) || dia < 1 || dia > 31)
    return { erro: "O dia do vencimento precisa ser de 1 a 31." };

  // Valor inicial opcional (carência, promoção de entrada) + valor cheio.
  const valor = paraNumero(texto(f, "valor"));
  const inicial = paraNumero(texto(f, "valor_inicial"));
  const mesesIniciais = Number(f.get("meses_iniciais") || 0);
  const faixas: Faixa[] =
    inicial !== null
      ? [
          { valor: inicial, meses: mesesIniciais },
          { valor: valor ?? 0, meses: null },
        ]
      : [{ valor: valor ?? 0, meses: null }];
  const erro = erroFaixas(faixas);
  if (erro) return { erro };

  return {
    termos: {
      servicos,
      inicio,
      prazo_meses: prazo,
      dia_vencimento: dia,
      forma_pagamento: texto(f, "forma_pagamento") || "pix",
      valores: faixas,
      multa: texto(f, "multa") || "1 (uma) mensalidade vigente",
      condicoes: texto(f, "condicoes") || null,
    },
  };
}

/**
 * Proposta aceita → contrato com link. Os termos do Anexo I entram aqui; os
 * dados do cliente, ele mesmo preenche pelo link.
 */
export async function criarContrato(f: FormData) {
  const supabase = await exigirAgencia();

  const nome = texto(f, "nome");
  if (!nome) voltar({ erro: "Dê um nome ao cliente." });
  const t = lerTermos(f);
  if (!t.termos) voltar({ erro: t.erro });

  const { data, error } = await supabase
    .from("contratos")
    .insert({ token: randomBytes(24).toString("base64url"), nome, ...t.termos })
    .select("id")
    .single();
  if (error) voltar({ erro: error.message });

  voltar({ novo: data.id });
}

/**
 * Termo aditivo a um contrato assinado: novos termos a partir de uma data. Os
 * dados do cliente vêm do contrato de origem, então o aditivo vai direto para
 * assinatura, sem link para preencher.
 */
export async function criarAditivo(f: FormData) {
  const supabase = await exigirAgencia();
  const origemId = texto(f, "origem_id");
  function deVolta(erro: string): never {
    redirect(`/agencia/contratos/${origemId}/aditivo?erro=${encodeURIComponent(erro)}`);
  }

  const { data: o } = await supabase
    .from("contratos")
    .select("nome, status, org_id, cnpj, razao_social, nome_fantasia, endereco, representante_nome, representante_cpf, whatsapp, email")
    .eq("id", origemId)
    .maybeSingle();
  if (!o || o.status !== "assinado" || !o.org_id) deVolta("Aditivo só sai de contrato assinado com empresa no portal.");

  const t = lerTermos(f);
  if (!t.termos) deVolta(t.erro);

  const { status: _s, org_id: _o, ...cliente } = o;
  const { data, error } = await supabase
    .from("contratos")
    .insert({
      token: randomBytes(24).toString("base64url"),
      tipo: "aditivo",
      origem_id: origemId,
      status: "preenchido",
      preenchido_em: new Date().toISOString(),
      ...cliente,
      ...t.termos,
    })
    .select("id")
    .single();
  if (error) deVolta(error.message);

  const r = await enviarParaAssinatura(data.id);
  if (!r.ok) voltar({ erro: `Aditivo criado, mas o envio ao Assinafy falhou: ${r.erro}` });
  voltar({ ok: "aditivo" });
}

/** Desiste do contrato: o link para de funcionar. Assinado não se cancela aqui. */
export async function cancelarContrato(f: FormData) {
  const supabase = await exigirAgencia();
  const { error } = await supabase
    .from("contratos")
    .update({ status: "cancelado" })
    .eq("id", texto(f, "id"))
    .in("status", ["aguardando_cliente", "preenchido"]);
  if (error) voltar({ erro: error.message });
  voltar({ ok: "1" });
}

/** Reenvia ao Assinafy um contrato cujo envio falhou. */
export async function reenviarContrato(f: FormData) {
  await exigirAgencia();
  const r = await enviarParaAssinatura(texto(f, "id"));
  if (!r.ok) voltar({ erro: `Envio ao Assinafy falhou: ${r.erro}` });
  voltar({ ok: "1" });
}

/** Contrato assinado cuja empresa não foi criada (o erro aparece na lista): tenta de novo. */
export async function criarEmpresaDoContrato(f: FormData) {
  await exigirAgencia();
  const db = clienteSecreto();
  const id = texto(f, "id");
  try {
    await concluirAssinado(db, id);
  } catch (e) {
    await db.from("contratos").update({ erro_envio: `Empresa não criada: ${(e as Error).message}` }).eq("id", id);
    voltar({ erro: `Não deu para criar a empresa: ${(e as Error).message}` });
  }
  revalidatePath("/agencia");
  voltar({ ok: "1" });
}

/** Onboarding no ClickUp que não abriu na assinatura: tenta de novo (completa o que faltou). */
export async function abrirOnboardingAgora(f: FormData) {
  await exigirAgencia();
  const db = clienteSecreto();
  const id = texto(f, "id");
  try {
    await abrirOnboardingDoContrato(db, id);
  } catch (e) {
    await db.from("contratos").update({ erro_envio: `Onboarding não aberto no ClickUp: ${(e as Error).message}` }).eq("id", id);
    voltar({ erro: `Não deu para abrir o onboarding: ${(e as Error).message}` });
  }
  voltar({ ok: "1" });
}
