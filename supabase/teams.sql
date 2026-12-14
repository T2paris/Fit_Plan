-- FitPlan: Equipas e Modo Coach multi-utilizador (Supabase PostgreSQL)
-- Executa este script no SQL Editor do Supabase (pode ser executado várias vezes).

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  coach_id uuid not null references auth.users (id) on delete cascade,
  coach_name text not null,
  team_name text not null,
  sport text not null,
  is_team_sport boolean not null default true,
  assigned_section smallint,
  sessions_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  name text not null,
  workouts integer not null default 0,
  ovr smallint not null default 72,
  streak integer not null default 0,
  joined_at timestamptz not null default now(),
  unique (team_id, user_id)
);

create index if not exists teams_coach_id_idx on public.teams (coach_id);
create index if not exists teams_code_idx on public.teams (code);
create index if not exists team_members_team_id_idx on public.team_members (team_id);
create index if not exists team_members_user_id_idx on public.team_members (user_id);

-- Permissões explícitas: apenas utilizadores autenticados
revoke all on table public.teams from anon;
revoke all on table public.team_members from anon;
grant select, insert, update, delete on table public.teams to authenticated;
grant select, insert, update, delete on table public.team_members to authenticated;

alter table public.teams enable row level security;
alter table public.team_members enable row level security;

-- Políticas RLS para `teams`
drop policy if exists "Teams: leitura autenticada" on public.teams;
create policy "Teams: leitura autenticada"
  on public.teams
  for select
  to authenticated
  using (true);

drop policy if exists "Teams: coach cria equipa" on public.teams;
create policy "Teams: coach cria equipa"
  on public.teams
  for insert
  to authenticated
  with check ((select auth.uid()) = coach_id);

drop policy if exists "Teams: coach atualiza propria equipa" on public.teams;
create policy "Teams: coach atualiza propria equipa"
  on public.teams
  for update
  to authenticated
  using ((select auth.uid()) = coach_id)
  with check ((select auth.uid()) = coach_id);

drop policy if exists "Teams: coach elimina propria equipa" on public.teams;
create policy "Teams: coach elimina propria equipa"
  on public.teams
  for delete
  to authenticated
  using ((select auth.uid()) = coach_id);

-- Políticas RLS para `team_members`
drop policy if exists "Team members: leitura autenticada" on public.team_members;
create policy "Team members: leitura autenticada"
  on public.team_members
  for select
  to authenticated
  using (true);

drop policy if exists "Team members: atleta entra ou coach adiciona" on public.team_members;
create policy "Team members: atleta entra ou coach adiciona"
  on public.team_members
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    or exists (
      select 1 from public.teams t
      where t.id = team_members.team_id and t.coach_id = (select auth.uid())
    )
  );

drop policy if exists "Team members: coach ou proprio atleta atualiza" on public.team_members;
create policy "Team members: coach ou proprio atleta atualiza"
  on public.team_members
  for update
  to authenticated
  using (
    (select auth.uid()) = user_id
    or exists (
      select 1 from public.teams t
      where t.id = team_members.team_id and t.coach_id = (select auth.uid())
    )
  )
  with check (
    (select auth.uid()) = user_id
    or exists (
      select 1 from public.teams t
      where t.id = team_members.team_id and t.coach_id = (select auth.uid())
    )
  );

drop policy if exists "Team members: coach remove ou atleta sai" on public.team_members;
create policy "Team members: coach remove ou atleta sai"
  on public.team_members
  for delete
  to authenticated
  using (
    (select auth.uid()) = user_id
    or exists (
      select 1 from public.teams t
      where t.id = team_members.team_id and t.coach_id = (select auth.uid())
    )
  );

-- Atualiza updated_at em `teams` com search_path fixo
create or replace function public.handle_teams_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_teams_updated_at on public.teams;
create trigger set_teams_updated_at
  before update on public.teams
  for each row
  execute function public.handle_teams_updated_at();
