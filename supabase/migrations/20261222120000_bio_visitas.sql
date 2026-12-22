-- Visitas da bio sob medida + resumo do painel de bio
--
-- `link_clicks` já guarda cada clique. Faltava a visita, para saber quantas
-- pessoas abriram a página e quantas delas clicaram em alguma coisa. Mesma
-- regra da Fase 3: só a chave secreta grava; quem lê é a RLS de posse.
--
-- `visitante` é o id que o navegador guarda (`bio-vid`) e manda na visita e no
-- clique: é ele que casa os dois. IP não serve sozinho, porque no 4G ele muda
-- entre a visita e o clique. Sem id (clique sem JavaScript), cai para IP +
-- navegador.
--
-- `origem` vem do `?o=` do endereço (`?o=qr` no QR Code do balcão). Texto livre
-- e curto, para dar para separar outras origens depois sem migration.

-- ---------------------------------------------------------------------------
-- Tabela
-- ---------------------------------------------------------------------------

create table if not exists public.link_views (
  id         bigint generated always as identity primary key,
  page_id    uuid not null references public.link_pages (id) on delete cascade,
  visited_at timestamptz not null default now(),
  visitante  text,
  origem     text,
  ip_hash    text,
  ua         text,
  referrer   text,
  fbclid     text,
  country    text,
  city       text,
  constraint link_views_origem_curta check (origem ~ '^[a-z0-9-]{1,20}$')
);

create index if not exists link_views_page_data_idx
  on public.link_views (page_id, visited_at desc);

alter table public.link_views  add column if not exists visitante text;
alter table public.link_clicks add column if not exists visitante text;

alter table public.link_views enable row level security;

drop policy if exists link_views_select on public.link_views;
create policy link_views_select on public.link_views
  for select to authenticated
  using (public.owns_link_page(page_id));

-- ---------------------------------------------------------------------------
-- Resumo por página
--
-- A conta fica no banco: somar linhas cruas no servidor esbarra no limite de
-- linhas por resposta da API. `security invoker` (o padrão): a RLS de quem
-- chama decide de quais páginas sai número.
--
-- Visitante = o id do navegador; sem ele, mesmo `ip_hash` + mesmo `ua`.
-- "Clicou" = esse visitante tem pelo menos um clique na mesma página, no
-- mesmo período, casado pelo id ou por IP + navegador.
-- ---------------------------------------------------------------------------

create or replace function public.bio_visitas_resumo(p_desde timestamptz)
returns table (page_id uuid, visitas bigint, pelo_qr bigint, visitantes bigint, clicaram bigint)
language sql
stable
set search_path = public
as $$
  with v as (
    select
      lv.page_id,
      lv.origem,
      coalesce(lv.visitante, lv.ip_hash || '|' || coalesce(lv.ua, '')) as chave,
      exists (
        select 1 from public.link_clicks c
        where c.page_id = lv.page_id
          and c.clicked_at >= p_desde
          and (
            c.visitante = lv.visitante
            or (c.ip_hash = lv.ip_hash and c.ua is not distinct from lv.ua)
          )
      ) as clicou
    from public.link_views lv
    where lv.visited_at >= p_desde
  )
  select
    page_id,
    count(*),
    count(*) filter (where origem = 'qr'),
    count(distinct chave),
    count(distinct chave) filter (where clicou)
  from v
  group by page_id;
$$;

create or replace function public.bio_cliques_resumo(p_desde timestamptz)
returns table (page_id uuid, rotulo text, cliques bigint)
language sql
stable
set search_path = public
as $$
  select page_id, rotulo, count(*)
  from public.link_clicks
  where clicked_at >= p_desde
  group by page_id, rotulo;
$$;

revoke execute on function public.bio_visitas_resumo(timestamptz) from anon;
revoke execute on function public.bio_cliques_resumo(timestamptz) from anon;
