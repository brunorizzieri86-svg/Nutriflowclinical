-- NutriFlow Clinical · Fase 1: tabelas e regras de acesso (RLS)
-- Cole no SQL Editor do projeto novo e clique em Run.

create table if not exists public.records (
  owner_id   uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  collection text        not null check (collection in
    ('patients','appointments','evaluations','notes','plans','foods','goals','checkins',
     'transactions','tasks','documents','audit','catalog','quotes')),
  id         text        not null check (id ~ '^[a-zA-Z0-9_-]{1,100}$'),
  data       jsonb       not null,
  deleted    boolean     not null default false,
  updated_at timestamptz not null default now(),
  primary key (owner_id, collection, id)
);

create table if not exists public.clinic_profile (
  owner_id   uuid        primary key default auth.uid() references auth.users(id) on delete cascade,
  data       jsonb       not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists records_sync_idx on public.records (owner_id, updated_at);

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists records_touch on public.records;
create trigger records_touch before insert or update on public.records
  for each row execute function public.touch_updated_at();
drop trigger if exists profile_touch on public.clinic_profile;
create trigger profile_touch before insert or update on public.clinic_profile
  for each row execute function public.touch_updated_at();

alter table public.records        enable row level security;
alter table public.clinic_profile enable row level security;

drop policy if exists records_own on public.records;
create policy records_own on public.records
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

drop policy if exists profile_own on public.clinic_profile;
create policy profile_own on public.clinic_profile
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- Acesso pela API só para usuários logados (nunca anônimo)
revoke all on public.records, public.clinic_profile from anon;
grant select, insert, update, delete on public.records, public.clinic_profile to authenticated;

-- Tempo real: celular e computador recebem as mudanças na hora
do $$
begin
  if not exists (select 1 from pg_publication_tables
                 where pubname='supabase_realtime' and schemaname='public' and tablename='records') then
    alter publication supabase_realtime add table public.records;
  end if;
  if not exists (select 1 from pg_publication_tables
                 where pubname='supabase_realtime' and schemaname='public' and tablename='clinic_profile') then
    alter publication supabase_realtime add table public.clinic_profile;
  end if;
end $$;
