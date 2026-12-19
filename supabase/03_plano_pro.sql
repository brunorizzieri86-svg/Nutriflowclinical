-- NutriFlow Clinical · Plano PRO: 30 dias grátis no primeiro acesso + códigos de ativação.
-- Cole no SQL Editor do Supabase e clique em Run. Pode rodar mais de uma vez.
-- As tabelas não têm acesso direto pela API: tudo passa pelas funções abaixo,
-- que conferem quem está logado. O gerador de códigos só funciona para administradores.

create table if not exists public.nf_contas (
  owner_id      uuid primary key references auth.users(id) on delete cascade,
  cod           text not null unique check (cod ~ '^NF-[A-Z0-9]{5}$'),
  plano         text not null default 'gratis'
                check (plano in ('gratis','mensal','semestral','anual','cortesia','dias','ilimitado','encerrado')),
  gratis_inicio timestamptz not null default now(),
  plano_ate     timestamptz not null default now() + interval '30 days',
  atualizado_em timestamptz not null default now()
);

create table if not exists public.nf_codigos (
  codigo     text primary key check (codigo ~ '^NF-[A-Z0-9]{4}-[A-Z0-9]{4}$'),
  plano      text not null default 'mensal',
  dias       int  check (dias is null or dias between 1 and 3660),
  ilimitado  boolean not null default false,
  para       uuid references public.nf_contas(owner_id) on delete set null,
  nota       text check (char_length(nota) <= 120),
  status     text not null default 'disponivel' check (status in ('disponivel','usado','revogado')),
  criado_em  timestamptz not null default now(),
  criado_por uuid,
  usado_por  uuid references public.nf_contas(owner_id) on delete set null,
  usado_em   timestamptz,
  plano_ate  timestamptz
);

create table if not exists public.nf_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists public.nf_tentativas (
  owner_id uuid not null,
  em       timestamptz not null default now()
);
create index if not exists nf_tentativas_idx on public.nf_tentativas (owner_id, em);

alter table public.nf_contas     enable row level security;
alter table public.nf_codigos    enable row level security;
alter table public.nf_admins     enable row level security;
alter table public.nf_tentativas enable row level security;
revoke all on public.nf_contas, public.nf_codigos, public.nf_admins, public.nf_tentativas from anon, authenticated;

-- ---------- utilidades ----------
create or replace function public.nf_rand(n int) returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random()*32)::int, 1), '')
  from generate_series(1, n)
$$;

create or replace function public.nf_garante_conta(p_uid uuid) returns public.nf_contas
language plpgsql security definer set search_path = '' as $$
declare r public.nf_contas; c text;
begin
  select * into r from public.nf_contas where owner_id = p_uid;
  if found then return r; end if;
  loop
    c := 'NF-' || public.nf_rand(5);
    exit when not exists (select 1 from public.nf_contas where cod = c);
  end loop;
  insert into public.nf_contas (owner_id, cod) values (p_uid, c)
    on conflict (owner_id) do nothing;
  select * into r from public.nf_contas where owner_id = p_uid;
  return r;
end $$;

create or replace function public.nf_json(r public.nf_contas) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('cod', r.cod, 'plano', r.plano, 'plano_ate', r.plano_ate,
    'gratis_inicio', r.gratis_inicio, 'agora', now(), 'ativo', r.plano_ate > now())
$$;

-- ---------- app do profissional ----------
-- Primeiro acesso cria a conta com 30 dias grátis. Depois só lê.
create or replace function public.nf_meu_plano() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sem_login'; end if;
  return public.nf_json(public.nf_garante_conta(auth.uid()));
end $$;

-- Erros voltam como {"erro": "..."} (sem exceção) para a tentativa errada ficar registrada:
-- mais de 10 erros em 1 hora bloqueia novas tentativas por um tempo.
create or replace function public.nf_ativar(p_codigo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); k text; x public.nf_codigos; r public.nf_contas; novo timestamptz; e text;
begin
  if uid is null then raise exception 'sem_login'; end if;
  if (select count(*) from public.nf_tentativas where owner_id = uid and em > now() - interval '1 hour') >= 10 then
    return jsonb_build_object('erro', 'muitas_tentativas');
  end if;
  k := upper(regexp_replace(coalesce(p_codigo,''), '[^A-Za-z0-9]', '', 'g'));
  if k like 'NF%' then k := substr(k, 3); end if;
  k := 'NF-' || substr(k,1,4) || '-' || substr(k,5,4);
  r := public.nf_garante_conta(uid);
  select * into x from public.nf_codigos where codigo = k for update;
  e := case when not found then 'codigo_invalido'
            when x.status = 'usado' then 'codigo_usado'
            when x.status = 'revogado' then 'codigo_cancelado'
            when x.para is not null and x.para <> uid then 'codigo_de_outra_conta' end;
  if e is not null then
    insert into public.nf_tentativas (owner_id) values (uid);
    delete from public.nf_tentativas where em < now() - interval '1 day';
    return jsonb_build_object('erro', e);
  end if;
  if x.ilimitado then novo := 'infinity';
  else novo := greatest(now(), r.plano_ate) + make_interval(days => x.dias); end if;
  update public.nf_contas set plano = case when x.ilimitado then 'ilimitado' else x.plano end,
         plano_ate = novo, atualizado_em = now()
   where owner_id = uid returning * into r;
  update public.nf_codigos set status = 'usado', usado_por = uid, usado_em = now(), plano_ate = novo
   where codigo = k;
  return public.nf_json(r) || jsonb_build_object('codigo', k, 'dias', x.dias, 'ilimitado', x.ilimitado);
end $$;

-- ---------- gerador (só administradores) ----------
create or replace function public.nf_admin_ok() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.nf_admins where user_id = auth.uid())
$$;

create or replace function public.nf_exige_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.nf_admin_ok() then raise exception 'sem_permissao'; end if;
end $$;

create or replace function public.nf_admin_gerar(p_plano text, p_dias int, p_ilimitado boolean, p_nota text, p_para text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare c text; pid uuid; em text; nm text;
begin
  perform public.nf_exige_admin();
  if p_plano not in ('mensal','semestral','anual','cortesia','dias') then raise exception 'plano_invalido'; end if;
  if not coalesce(p_ilimitado,false) and (p_dias is null or p_dias < 1 or p_dias > 3660) then raise exception 'dias_invalidos'; end if;
  if nullif(trim(p_para),'') is not null then
    select k.owner_id, u.email, u.raw_user_meta_data->>'name' into pid, em, nm
      from public.nf_contas k join auth.users u on u.id = k.owner_id where k.cod = upper(trim(p_para));
    if pid is null then raise exception 'id_nao_encontrado'; end if;
  end if;
  loop
    c := 'NF-' || public.nf_rand(4) || '-' || public.nf_rand(4);
    exit when not exists (select 1 from public.nf_codigos where codigo = c);
  end loop;
  insert into public.nf_codigos (codigo, plano, dias, ilimitado, para, nota, criado_por)
    values (c, p_plano, case when p_ilimitado then null else p_dias end, coalesce(p_ilimitado,false), pid, nullif(trim(p_nota),''), auth.uid());
  return jsonb_build_object('codigo', c, 'plano', p_plano, 'dias', case when p_ilimitado then null else p_dias end,
    'ilimitado', coalesce(p_ilimitado,false), 'para', upper(nullif(trim(p_para),'')), 'conta', coalesce(nm, em));
end $$;

create or replace function public.nf_admin_codigos(p_limite int default 300) returns setof jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.nf_exige_admin();
  return query
  select jsonb_build_object('codigo', x.codigo, 'plano', x.plano, 'dias', x.dias, 'ilimitado', x.ilimitado,
     'nota', x.nota, 'status', x.status, 'criado_em', x.criado_em, 'usado_em', x.usado_em, 'plano_ate', x.plano_ate,
     'para_cod', kp.cod, 'conta', coalesce(uu.raw_user_meta_data->>'name', uu.email), 'conta_id', ku.cod)
  from public.nf_codigos x
  left join public.nf_contas kp on kp.owner_id = x.para
  left join public.nf_contas ku on ku.owner_id = x.usado_por
  left join auth.users uu on uu.id = x.usado_por
  order by x.criado_em desc limit least(greatest(coalesce(p_limite,300),1),1000);
end $$;

create or replace function public.nf_admin_contas(p_busca text default null) returns setof jsonb
language plpgsql stable security definer set search_path = '' as $$
declare b text := nullif(trim(coalesce(p_busca,'')),'');
begin
  perform public.nf_exige_admin();
  return query
  select jsonb_build_object('id', k.owner_id, 'cod', k.cod, 'plano', k.plano, 'plano_ate', k.plano_ate,
     'ativo', k.plano_ate > now(), 'email', u.email, 'nome', u.raw_user_meta_data->>'name',
     'clinica', u.raw_user_meta_data->>'clinic', 'desde', k.gratis_inicio)
  from public.nf_contas k join auth.users u on u.id = k.owner_id
  where b is null or k.cod ilike '%'||b||'%' or u.email ilike '%'||b||'%' or (u.raw_user_meta_data->>'name') ilike '%'||b||'%'
  order by k.plano_ate asc limit 200;
end $$;

create or replace function public.nf_admin_revogar(p_codigo text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.nf_exige_admin();
  if exists (select 1 from public.nf_codigos where codigo = upper(trim(p_codigo)) and status = 'usado') then raise exception 'codigo_usado'; end if;
  update public.nf_codigos set status = 'revogado' where codigo = upper(trim(p_codigo));
end $$;

create or replace function public.nf_admin_plano(p_owner uuid, p_acao text, p_dias int default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.nf_contas;
begin
  perform public.nf_exige_admin();
  if p_acao = 'dias' then
    if p_dias is null or p_dias < 1 or p_dias > 3660 then raise exception 'dias_invalidos'; end if;
    update public.nf_contas set plano = case when plano in ('gratis','encerrado') then 'dias' else plano end,
      plano_ate = greatest(now(), plano_ate) + make_interval(days => p_dias), atualizado_em = now()
      where owner_id = p_owner and plano <> 'ilimitado' returning * into r;
  elsif p_acao = 'ilimitado' then
    update public.nf_contas set plano = 'ilimitado', plano_ate = 'infinity', atualizado_em = now() where owner_id = p_owner returning * into r;
  elsif p_acao = 'encerrar' then
    update public.nf_contas set plano = 'encerrado', plano_ate = now(), atualizado_em = now() where owner_id = p_owner returning * into r;
  else raise exception 'acao_invalida'; end if;
  if r.owner_id is null then select * into r from public.nf_contas where owner_id = p_owner; end if;
  if r.owner_id is null then raise exception 'conta_nao_encontrada'; end if;
  return public.nf_json(r);
end $$;

revoke all on function public.nf_rand(int), public.nf_garante_conta(uuid), public.nf_json(public.nf_contas), public.nf_exige_admin() from public, anon, authenticated;
revoke all on function public.nf_meu_plano(), public.nf_ativar(text), public.nf_admin_ok(),
  public.nf_admin_gerar(text,int,boolean,text,text), public.nf_admin_codigos(int), public.nf_admin_contas(text),
  public.nf_admin_revogar(text), public.nf_admin_plano(uuid,text,int) from public, anon;
grant execute on function public.nf_meu_plano(), public.nf_ativar(text), public.nf_admin_ok(),
  public.nf_admin_gerar(text,int,boolean,text,text), public.nf_admin_codigos(int), public.nf_admin_contas(text),
  public.nf_admin_revogar(text), public.nf_admin_plano(uuid,text,int) to authenticated;

-- Administrador do gerador: troque o e-mail abaixo pelo da sua conta do NutriFlow e rode esta linha.
-- insert into public.nf_admins (user_id) select id from auth.users where email = 'SEU-EMAIL-AQUI' on conflict do nothing;
