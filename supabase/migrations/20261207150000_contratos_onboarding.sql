-- Onboarding no ClickUp quando o contrato assinado cria uma empresa nova.
-- null = não se aplica (aditivo, cliente que já existia); 'pendente' = a abrir;
-- senão, o id da task `[CLIENTE] Onboarding` no ClickUp.
alter table public.contratos add column if not exists onboarding_clickup text;
