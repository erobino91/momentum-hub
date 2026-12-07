-- Termo aditivo: muda o Anexo I de um contrato já assinado a partir de uma data.
-- Mesma tabela e mesmo caminho (PDF → Assinafy → webhook): o aditivo copia os
-- dados do cliente do contrato de origem e nasce `preenchido`, sem link.
-- `inicio` num aditivo = a partir de quando a nova redação vale.

alter table public.contratos
  add column if not exists tipo text not null default 'contrato'
    check (tipo in ('contrato', 'aditivo')),
  add column if not exists origem_id uuid references public.contratos(id) on delete restrict;

alter table public.contratos drop constraint if exists contratos_aditivo_tem_origem;
alter table public.contratos add constraint contratos_aditivo_tem_origem
  check ((tipo = 'aditivo') = (origem_id is not null));
