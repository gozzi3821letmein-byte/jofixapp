-- Jofix – im Supabase SQL Editor komplett ausführen (Run)

-- 1) Passwort-Prüfung: Die App schickt das Familien-Passwort als Header mit.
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

-- 3) Zugriff nur mit richtigem Passwort (Row Level Security)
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

grant execute on function public.family_ok() to anon, authenticated;
grant execute on function public.check_code() to anon, authenticated;
