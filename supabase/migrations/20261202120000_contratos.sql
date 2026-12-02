-- Contrato automático (Fase 1): a proposta aceita vira um link; o cliente preenche
-- os próprios dados por ele. Assinatura (Assinafy) e criação da empresa vêm nas
-- fases seguintes e só acrescentam colunas já previstas aqui.
--
-- Como `billing_*`, é da agência: policy `is_agency()`. A página pública `/c/<token>`
-- lê e grava pelo client secreto, sempre filtrando pelo token.

create table if not exists public.contratos (
  id             uuid primary key default gen_random_uuid(),
  -- Gerado no app (crypto.randomBytes). Quem tem o token vê e preenche este contrato.
  token          text not null unique check (length(token) >= 32),
  status         text not null default 'aguardando_cliente'
                   check (status in ('aguardando_cliente', 'preenchido', 'enviado', 'assinado', 'cancelado')),
  -- Como a agência chama o cliente antes de ter a razão social.
  nome           text not null check (length(trim(nome)) > 0),

  -- Anexo I, combinado na negociação.
  servicos       text[] not null check (cardinality(servicos) > 0),
  inicio         date not null,
  prazo_meses    smallint not null default 3 check (prazo_meses between 1 and 36),
  dia_vencimento smallint not null check (dia_vencimento between 1 and 31),
  forma_pagamento text not null default 'pix' check (forma_pagamento in ('pix', 'boleto', 'cartao')),
  -- Faixas em ordem: [{"valor": 800, "meses": 3}, {"valor": 1500, "meses": null}].
  -- `meses` null = dali em diante (só a última faixa).
  valores        jsonb not null check (jsonb_typeof(valores) = 'array' and jsonb_array_length(valores) > 0),
  multa          text not null default '1 (uma) mensalidade vigente',
  condicoes      text,

  -- Preenchido pelo cliente no link.
  cnpj               text check (cnpj ~ '^\d{14}$'),
  razao_social       text,
  nome_fantasia      text,
  endereco           text,
  representante_nome text,
  representante_cpf  text check (representante_cpf ~ '^\d{11}$'),
  whatsapp           text check (whatsapp ~ '^\d{10,13}$'),
  email              text,
  preenchido_em      timestamptz,

  -- Fases 3 e 4.
  assinafy_document_id text unique,
  assinado_em          timestamptz,
  org_id               uuid references public.orgs(id) on delete set null,

  created_at     timestamptz not null default now(),

  constraint contratos_preenchido_completo check (
    status = 'aguardando_cliente' or status = 'cancelado' or (
      cnpj is not null and razao_social is not null and endereco is not null
      and representante_nome is not null and representante_cpf is not null
      and whatsapp is not null and email is not null and preenchido_em is not null
    )
  )
);

create index if not exists contratos_created_at on public.contratos (created_at desc);

alter table public.contratos enable row level security;

drop policy if exists contratos_agencia on public.contratos;
create policy contratos_agencia on public.contratos
  for all to authenticated
  using (public.is_agency())
  with check (public.is_agency());
