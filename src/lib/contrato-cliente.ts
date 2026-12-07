import type { SupabaseClient } from "@supabase/supabase-js";
import { MODULE_KEYS } from "@/lib/modules";
import { servicosMarcados, slugDe, valoresDatados, type Faixa } from "@/lib/contrato";
import { abrirOnboarding } from "@/lib/clickup";

/**
 * Contrato assinado → cliente no portal: a empresa com os quatro módulos, o
 * contrato de cobrança (CNPJ, e-mail, WhatsApp, dia, forma) e os valores datados.
 *
 * Mesmo CNPJ já cadastrado na cobrança = mesma empresa (atualiza, não duplica).
 *
 * Idempotente pelo `contratos.org_id`: gravado no fim, então uma volta que caiu
 * no meio é refeita pelo próximo aviso do Assinafy (ou pelo botão da agência), e
 * a empresa criada na volta anterior é reaproveitada pelo slug.
 */

type Contrato = {
  id: string;
  nome: string;
  org_id: string | null;
  inicio: string;
  dia_vencimento: number;
  forma_pagamento: string;
  valores: Faixa[];
  condicoes: string | null;
  cnpj: string;
  email: string;
  whatsapp: string;
  assinado_em: string | null;
};

export async function criarClienteDoContrato(db: SupabaseClient, contratoId: string) {
  const { data: c, error } = await db
    .from("contratos")
    .select("id, nome, org_id, inicio, dia_vencimento, forma_pagamento, valores, condicoes, cnpj, email, whatsapp, assinado_em")
    .eq("id", contratoId)
    .single<Contrato>();
  if (error) throw error;
  if (c.org_id) return c.org_id;

  // Cliente que já está no portal (mesmo CNPJ na cobrança) assinando de novo:
  // a empresa é a dele, e o cadastro de cobrança é atualizado, não duplicado.
  const { data: doCnpj } = await db
    .from("billing_contracts")
    .select("org_id")
    .eq("cpf_cnpj", c.cnpj)
    .limit(1)
    .maybeSingle();
  const base = slugDe(c.nome);
  let orgId: string | null = doCnpj?.org_id ?? null;
  // Senão, empresa nova. Reaproveita a de uma volta anterior (mesmo slug, ainda
  // sem cobrança nem contrato); slug ocupado por outra empresa ganha -2, -3…
  for (let n = 1; !orgId && n < 20; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const { data: ja } = await db.from("orgs").select("id").eq("slug", slug).maybeSingle();
    if (ja) {
      const { data: cobranca } = await db.from("billing_contracts").select("id").eq("org_id", ja.id).maybeSingle();
      const { data: deOutro } = await db.from("contratos").select("id").eq("org_id", ja.id).limit(1).maybeSingle();
      if (!cobranca && !deOutro) orgId = ja.id;
      continue;
    }
    const { data: nova, error: e } = await db.from("orgs").insert({ name: c.nome, slug }).select("id").single();
    if (e) throw e;
    orgId = nova.id;
  }
  if (!orgId) throw new Error(`Sem slug livre para "${c.nome}".`);

  const { error: eMod } = await db
    .from("module_config")
    .upsert(MODULE_KEYS.map((m) => ({ org_id: orgId, module: m })), { onConflict: "org_id,module", ignoreDuplicates: true });
  if (eMod) throw eMod;

  const assinado = (c.assinado_em ?? new Date().toISOString()).slice(0, 10).split("-").reverse().join("/");
  const { data: cobranca, error: eCob } = await db
    .from("billing_contracts")
    .upsert(
      {
        org_id: orgId,
        situacao: "ativo",
        dia_vencimento: c.dia_vencimento,
        forma_pagamento: c.forma_pagamento,
        cliente_desde: c.inicio,
        observacao: [`Contrato assinado em ${assinado} (Assinafy).`, c.condicoes?.trim()].filter(Boolean).join(" "),
        cpf_cnpj: c.cnpj,
        email: c.email,
        telefone: c.whatsapp,
      },
      { onConflict: "org_id" },
    )
    .select("id")
    .single();
  if (eCob) throw eCob;

  const { error: eVal } = await db
    .from("billing_values")
    .upsert(
      valoresDatados(c.inicio, c.valores).map((v) => ({ contract_id: cobranca.id, ...v })),
      { onConflict: "contract_id,vigente_desde" },
    );
  if (eVal) throw eVal;

  // Empresa nova abre onboarding no ClickUp; cliente que já existia, não.
  const { error: eFim } = await db
    .from("contratos")
    .update({ org_id: orgId, erro_envio: null, onboarding_clickup: doCnpj ? null : "pendente" })
    .eq("id", c.id);
  if (eFim) throw eFim;
  return orgId;
}

/**
 * Onboarding no ClickUp de um contrato que criou empresa nova. O id da task vai
 * para o banco assim que ela nasce (`abrindo:<id>`), então uma volta que caiu no
 * meio completa a mesma task em vez de abrir outra.
 */
export async function abrirOnboardingDoContrato(db: SupabaseClient, id: string) {
  const { data: c, error } = await db
    .from("contratos")
    .select("nome, inicio, servicos, onboarding_clickup")
    .eq("id", id)
    .single<{ nome: string; inicio: string; servicos: string[]; onboarding_clickup: string | null }>();
  if (error) throw error;
  const estado = c.onboarding_clickup;
  if (!estado || (estado !== "pendente" && !estado.startsWith("abrindo:"))) return null;

  const existente = estado.startsWith("abrindo:") ? estado.slice("abrindo:".length) : null;
  const r = await abrirOnboarding({
    cliente: c.nome,
    inicio: c.inicio,
    servicos: Object.keys(servicosMarcados(c.servicos)),
    existente,
    aoCriar: async (taskId) => {
      await db.from("contratos").update({ onboarding_clickup: `abrindo:${taskId}` }).eq("id", id);
    },
  });
  await db.from("contratos").update({ onboarding_clickup: r.id, erro_envio: null }).eq("id", id);
  return r;
}

/**
 * Termo aditivo assinado → cobrança atualizada a partir da data dele: dia,
 * forma de pagamento e valores. Os valores marcados para depois dessa data (o
 * resto de um escalonado antigo) saem e entram as faixas do aditivo. Cobrança
 * já gerada não muda — ela congela o valor quando nasce.
 *
 * Idempotente pelo `org_id` do aditivo, gravado no fim.
 */
export async function aplicarAditivo(db: SupabaseClient, aditivoId: string) {
  const { data: a, error } = await db
    .from("contratos")
    .select("id, org_id, origem_id, inicio, dia_vencimento, forma_pagamento, valores, assinado_em")
    .eq("id", aditivoId)
    .single<{ id: string; org_id: string | null; origem_id: string; inicio: string; dia_vencimento: number; forma_pagamento: string; valores: Faixa[]; assinado_em: string | null }>();
  if (error) throw error;
  if (a.org_id) return a.org_id;

  const { data: origem } = await db.from("contratos").select("org_id").eq("id", a.origem_id).single();
  const orgId: string | null = origem?.org_id ?? null;
  if (!orgId) throw new Error("O contrato original ainda não tem empresa no portal.");

  const { data: cob, error: eCob } = await db
    .from("billing_contracts")
    .select("id, observacao")
    .eq("org_id", orgId)
    .single();
  if (eCob) throw new Error("A empresa não tem cadastro de cobrança.");

  const br = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/");
  const nota = `Termo aditivo assinado em ${br(a.assinado_em ?? new Date().toISOString())}, vale a partir de ${br(a.inicio)}.`;
  const { error: eUp } = await db
    .from("billing_contracts")
    .update({
      situacao: "ativo",
      dia_vencimento: a.dia_vencimento,
      forma_pagamento: a.forma_pagamento,
      observacao: [cob.observacao, nota].filter(Boolean).join(" "),
    })
    .eq("id", cob.id);
  if (eUp) throw eUp;

  const novos = valoresDatados(a.inicio, a.valores);
  const { error: eDel } = await db
    .from("billing_values")
    .delete()
    .eq("contract_id", cob.id)
    .gte("vigente_desde", novos[0].vigente_desde);
  if (eDel) throw eDel;
  const { error: eVal } = await db
    .from("billing_values")
    .insert(novos.map((v) => ({ contract_id: cob.id, ...v })));
  if (eVal) throw eVal;

  const { error: eFim } = await db.from("contratos").update({ org_id: orgId, erro_envio: null }).eq("id", a.id);
  if (eFim) throw eFim;
  return orgId;
}

/**
 * O que fazer quando um contrato do hub fica assinado: cliente novo (+ onboarding
 * no ClickUp) ou aditivo. Falha no ClickUp não desfaz nada nem lança: fica em
 * `erro_envio` e a agência abre o onboarding pelo botão da lista.
 */
export async function concluirAssinado(db: SupabaseClient, id: string) {
  const { data, error } = await db.from("contratos").select("tipo").eq("id", id).single();
  if (error) throw error;
  if (data.tipo === "aditivo") return aplicarAditivo(db, id);
  const orgId = await criarClienteDoContrato(db, id);
  await abrirOnboardingDoContrato(db, id).catch(async (e) => {
    await db.from("contratos").update({ erro_envio: `Onboarding não aberto no ClickUp: ${(e as Error).message}` }).eq("id", id);
  });
  return orgId;
}
