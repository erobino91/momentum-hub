import type { SupabaseClient } from "@supabase/supabase-js";
import { MODULE_KEYS } from "@/lib/modules";
import { slugDe, valoresDatados, type Faixa } from "@/lib/contrato";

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

  const { error: eFim } = await db.from("contratos").update({ org_id: orgId, erro_envio: null }).eq("id", c.id);
  if (eFim) throw eFim;
  return orgId;
}
