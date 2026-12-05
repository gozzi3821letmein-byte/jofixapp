-- Jofix 1.1 – im Supabase SQL Editor komplett ausführen (Run)
-- WICHTIG: Vorher alte Konten löschen (siehe Anleitung): delete from public.members;

create extension if not exists pgcrypto with schema extensions;

-- 1) Familien-Passwort (wird als Header mitgeschickt und hier geprüft)
create or replace function public.family_ok() returns boolean
language sql stable as $$
  select coalesce(current_setting('request.headers', true)::json ->> 'x-family-code', '') = 'HEUSCHRECKEN12345'
$$;
create or replace function public.check_code() returns boolean
language sql stable as $$ select public.family_ok() $$;

-- 2) Tabellen
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  avatar text,
  created_at timestamptz default now()
);
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null,
  note text default '',
  created_at timestamptz default now()
);
create table if not exists public.rsvps (
  event_id uuid references public.events(id) on delete cascade,
  member_id uuid references public.members(id) on delete cascade,
  status text not null check (status in ('komme','vielleicht','nicht')),
  primary key (event_id, member_id)
);
create table if not exists public.meals (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references public.events(id) on delete cascade,
  name text not null,
  created_by uuid references public.members(id) on delete set null,
  created_at timestamptz default now()
);
create table if not exists public.meal_votes (
  meal_id uuid references public.meals(id) on delete cascade,
  member_id uuid references public.members(id) on delete cascade,
  primary key (meal_id, member_id)
);
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  member_id uuid references public.members(id) on delete cascade,
  text text not null,
  created_at timestamptz default now()
);

-- Jeder Name nur einmal (Groß-/Kleinschreibung egal)
create unique index if not exists members_name_unique on public.members (lower(name));

-- Konto-Passwörter (niemand kann diese Tabelle direkt lesen)
create table if not exists public.member_secrets (
  member_id uuid primary key references public.members(id) on delete cascade,
  pass_hash text not null,
  token uuid not null default gen_random_uuid()
);
alter table public.member_secrets enable row level security;
revoke all on public.member_secrets from anon, authenticated;

-- 3) Zugriff nur mit Familien-Passwort (Row Level Security)
do $$
declare t text;
begin
  foreach t in array array['members','events','rsvps','meals','meal_votes','messages'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists family_all on public.%I', t);
    execute format('create policy family_all on public.%I for all to anon, authenticated using (public.family_ok()) with check (public.family_ok())', t);
    execute format('grant select, insert, update, delete on public.%I to anon, authenticated', t);
  end loop;
end $$;

-- Konten nur über die Funktionen unten ändern; Nachrichten nur lesen/schreiben
revoke insert, update, delete on public.members from anon, authenticated;
drop policy if exists family_all on public.messages;
drop policy if exists messages_read on public.messages;
drop policy if exists messages_write on public.messages;
create policy messages_read on public.messages for select to anon, authenticated using (public.family_ok());
create policy messages_write on public.messages for insert to anon, authenticated with check (public.family_ok());
revoke update, delete on public.messages from anon, authenticated;

-- 4) Konto-Funktionen
create or replace function public.create_member(p_name text, p_avatar text, p_pass text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_id uuid; v_tok uuid;
begin
  if not family_ok() then raise exception 'Kein Zugriff'; end if;
  if length(trim(p_name)) = 0 or length(p_pass) < 4 then raise exception 'Ungültige Eingabe'; end if;
  insert into members (name, avatar) values (trim(p_name), p_avatar) returning id into v_id;
  insert into member_secrets (member_id, pass_hash) values (v_id, crypt(p_pass, gen_salt('bf'))) returning token into v_tok;
  return json_build_object('id', v_id, 'token', v_tok);
end $$;

create or replace function public.login_member(p_id uuid, p_pass text)
returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare v uuid;
begin
  if not family_ok() then return null; end if;
  select token into v from member_secrets where member_id = p_id and pass_hash = crypt(p_pass, pass_hash);
  return v;
end $$;

create or replace function public.update_member(p_token uuid, p_name text, p_avatar text)
returns void language sql security definer set search_path = public as $$
  update members set name = coalesce(nullif(trim(p_name), ''), name), avatar = coalesce(p_avatar, avatar)
  where id = (select member_id from member_secrets where token = p_token) and family_ok();
$$;

create or replace function public.delete_message(p_msg uuid, p_token uuid)
returns void language sql security definer set search_path = public as $$
  delete from messages
  where id = p_msg and member_id = (select member_id from member_secrets where token = p_token) and family_ok();
$$;

grant execute on function public.family_ok(), public.check_code(), public.create_member(text,text,text),
  public.login_member(uuid,text), public.update_member(uuid,text,text), public.delete_message(uuid,uuid) to anon, authenticated;
