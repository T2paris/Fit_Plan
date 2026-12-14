-- FitPlan: Ranking global por modalidade + Fotografias de perfil
-- Executa este script no SQL Editor do Supabase (pode ser executado várias vezes).
--
-- Notas de segurança:
--  * As políticas abaixo são PERMISSIVAS e somam-se às que já tens (ex.: "ver o próprio perfil").
--  * Só ficam visíveis para outros utilizadores autenticados os atletas com show_in_ranking = true.
--  * Nenhuma política permite escrever dados de outro utilizador.

-- ── 1. Leitura do ranking (apenas utilizadores autenticados) ──

grant select on table public.profiles to authenticated;
grant select on table public.user_sports to authenticated;
grant select on table public.user_scores to authenticated;
grant select on table public.sports to authenticated;

drop policy if exists "Ranking: perfis visiveis" on public.profiles;
create policy "Ranking: perfis visiveis"
  on public.profiles
  for select
  to authenticated
  using (show_in_ranking = true or (select auth.uid()) = id);

drop policy if exists "Ranking: modalidades de atletas visiveis" on public.user_sports;
create policy "Ranking: modalidades de atletas visiveis"
  on public.user_sports
  for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or exists (
      select 1 from public.profiles p
      where p.id = user_sports.user_id and p.show_in_ranking = true
    )
  );

drop policy if exists "Ranking: pontuacoes de atletas visiveis" on public.user_scores;
create policy "Ranking: pontuacoes de atletas visiveis"
  on public.user_scores
  for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or exists (
      select 1 from public.profiles p
      where p.id = user_scores.user_id and p.show_in_ranking = true
    )
  );

drop policy if exists "Catalogo de modalidades" on public.sports;
create policy "Catalogo de modalidades"
  on public.sports
  for select
  to authenticated
  using (true);

-- Índices para as consultas do ranking
create index if not exists user_sports_sport_id_idx on public.user_sports (sport_id);

-- ── 2. Bucket público para fotografias de perfil ──

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Cada utilizador só pode gerir ficheiros dentro da sua pasta: avatars/<user_id>/...
-- (upsert precisa de INSERT + SELECT + UPDATE)
drop policy if exists "Avatars: ler propria pasta" on storage.objects;
create policy "Avatars: ler propria pasta"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Avatars: enviar para propria pasta" on storage.objects;
create policy "Avatars: enviar para propria pasta"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Avatars: atualizar propria pasta" on storage.objects;
create policy "Avatars: atualizar propria pasta"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Avatars: apagar propria pasta" on storage.objects;
create policy "Avatars: apagar propria pasta"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
