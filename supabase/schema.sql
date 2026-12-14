-- FitPlan: tabela de estado sincronizado por utilizador (Supabase PostgreSQL)
-- Executa este script no SQL Editor do teu projeto Supabase.

create table if not exists public.user_states (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Exposição controlada via Data API: apenas utilizadores autenticados
revoke all on table public.user_states from anon;
grant select, insert, update on table public.user_states to authenticated;

alter table public.user_states enable row level security;

-- Políticas RLS seguindo as boas práticas Supabase (TO authenticated + (select auth.uid()))
drop policy if exists "Users can read own state" on public.user_states;
create policy "Users can read own state"
  on public.user_states
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own state" on public.user_states;
create policy "Users can insert own state"
  on public.user_states
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own state" on public.user_states;
create policy "Users can update own state"
  on public.user_states
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Atualiza automaticamente updated_at com search_path fixo (seguro)
create or replace function public.handle_user_states_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_user_states_updated_at on public.user_states;
create trigger set_user_states_updated_at
  before update on public.user_states
  for each row
  execute function public.handle_user_states_updated_at();
