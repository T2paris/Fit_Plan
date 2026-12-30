-- FitPlan: Subscrições mensais/anuais (preparado para webhook RevenueCat / App Store / Google Play)
-- Executa este script no SQL Editor do Supabase quando ativares pagamentos em produção.

create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  tier text not null default 'free' check (tier in ('free', 'pro', 'coach')),
  plan text check (plan in ('monthly', 'annual')),
  status text not null default 'inactive' check (status in ('inactive', 'trialing', 'active', 'canceled', 'expired')),
  provider text default 'revenuecat',
  provider_customer_id text,
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

revoke all on table public.subscriptions from anon;
grant select on table public.subscriptions to authenticated;

alter table public.subscriptions enable row level security;

-- Utilizador só pode LER o seu próprio estado de subscrição (escritas vêm do webhook/service_role)
drop policy if exists "Subscriptions: ler propria subscrição" on public.subscriptions;
create policy "Subscriptions: ler propria subscrição"
  on public.subscriptions
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create or replace function public.handle_subscriptions_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_subscriptions_updated_at on public.subscriptions;
create trigger set_subscriptions_updated_at
  before update on public.subscriptions
  for each row
  execute function public.handle_subscriptions_updated_at();
