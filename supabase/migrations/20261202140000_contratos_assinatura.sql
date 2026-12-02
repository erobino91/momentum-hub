-- Contrato automático (Fase 3): assinatura pelo Assinafy.
--
-- `recusado`: o cliente (ou a MMT) recusou assinar no Assinafy. O PDF assinado
-- fica no bucket privado `contratos` (`<id>.pdf`), sem policy nenhuma: só o
-- client secreto do servidor lê e grava — a rota da agência confere `is_agency()`
-- antes de entregar.

alter table public.contratos drop constraint if exists contratos_status_check;
alter table public.contratos add constraint contratos_status_check
  check (status in ('aguardando_cliente', 'preenchido', 'enviado', 'assinado', 'recusado', 'cancelado'));

-- Recusado também tem os dados do cliente completos.
alter table public.contratos drop constraint if exists contratos_preenchido_completo;
alter table public.contratos add constraint contratos_preenchido_completo check (
  status = 'aguardando_cliente' or status = 'cancelado' or (
    cnpj is not null and razao_social is not null and endereco is not null
    and representante_nome is not null and representante_cpf is not null
    and whatsapp is not null and email is not null and preenchido_em is not null
  )
);

-- Por que o envio falhou da última vez (a agência vê e reenvia).
alter table public.contratos add column if not exists erro_envio text;

insert into storage.buckets (id, name, public)
values ('contratos', 'contratos', false)
on conflict (id) do nothing;
