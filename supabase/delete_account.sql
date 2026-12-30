-- FitPlan: Eliminação permanente da própria conta (obrigatório Apple App Store & Google Play)
-- Executa este script no SQL Editor do Supabase.

create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Não autenticado';
  end if;

  -- Remove ficheiros de avatar do utilizador no Storage
  delete from storage.objects
  where bucket_id = 'avatars'
    and (storage.foldername(name))[1] = v_uid::text;

  -- Remove o utilizador em auth.users (cascata elimina profiles, runs, preferences, etc.)
  delete from auth.users
  where id = v_uid;
end;
$$;

-- Apenas utilizadores autenticados podem invocar esta função (e só apagam a sua própria conta)
revoke all on function public.delete_own_account() from public;
revoke all on function public.delete_own_account() from anon;
grant execute on function public.delete_own_account() to authenticated;
