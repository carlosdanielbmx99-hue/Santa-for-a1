-- SANTA FORÇA 2.2.6 — perfis completos, biblioteca de vídeos e escalações por evento
-- Execute no SQL Editor do Supabase após fazer backup e conferir o esquema atual.
-- Esta migração é idempotente: pode ser reaplicada sem duplicar colunas/políticas.
begin;

alter table public.athletes
  add column if not exists height numeric,
  add column if not exists modality text not null default 'Basquete',
  add column if not exists position text,
  add column if not exists photo_path text;

alter table public.exercise_library
  add column if not exists modality text not null default 'Basquete',
  add column if not exists video_path text;

-- O bucket continua privado. Vídeos podem ser consultados por URLs assinadas,
-- geradas apenas após autenticação, e não ficam publicamente expostos.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'sf-team-media',
  'sf-team-media',
  false,
  52428800,
  array['image/jpeg','image/png','image/webp','application/pdf','text/plain','video/mp4','video/webm','video/quicktime']
)
on conflict (id) do update
set public = false,
    file_size_limit = 52428800,
    allowed_mime_types = array['image/jpeg','image/png','image/webp','application/pdf','text/plain','video/mp4','video/webm','video/quicktime'];

-- Garante leitura dos exercícios publicados pelos membros e gestão exclusiva do ADM.
alter table public.exercise_library enable row level security;
drop policy if exists sf_exercises_read_authenticated on public.exercise_library;
create policy sf_exercises_read_authenticated
  on public.exercise_library for select to authenticated
  using (is_published or public.is_sf_admin());
drop policy if exists sf_exercises_manage_admin on public.exercise_library;
create policy sf_exercises_manage_admin
  on public.exercise_library for all to authenticated
  using (public.is_sf_admin()) with check (public.is_sf_admin());

-- Reaproveita as políticas privadas do bucket usadas pelo aplicativo.
drop policy if exists sf_private_media_read_members on storage.objects;
create policy sf_private_media_read_members on storage.objects
  for select to authenticated using (
    bucket_id = 'sf-team-media' and (
      public.is_sf_admin()
      or exists (
        select 1 from public.exercise_library e
        where e.is_published = true and e.video_path = storage.objects.name
      )
      or exists (
        select 1 from public.athletes a
        where a.photo_path = storage.objects.name and public.sf_owns_athlete(a.id)
      )
      or exists (
        select 1 from public.team_media m
        where m.storage_path = storage.objects.name
      )
      or exists (
        select 1 from public.team_documents d
        where d.storage_path = storage.objects.name
      )
    )
  );
drop policy if exists sf_private_media_write_admin on storage.objects;
create policy sf_private_media_write_admin on storage.objects
  for insert to authenticated with check (bucket_id = 'sf-team-media' and public.is_sf_admin());
drop policy if exists sf_private_media_update_admin on storage.objects;
create policy sf_private_media_update_admin on storage.objects
  for update to authenticated using (bucket_id = 'sf-team-media' and public.is_sf_admin())
  with check (bucket_id = 'sf-team-media' and public.is_sf_admin());
drop policy if exists sf_private_media_delete_admin on storage.objects;
create policy sf_private_media_delete_admin on storage.objects
  for delete to authenticated using (bucket_id = 'sf-team-media' and public.is_sf_admin());

commit;
