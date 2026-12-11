-- Santa Força 2.2.1 — correção aditiva das duas tabelas ausentes.
-- Execute SOMENTE depois de revisar este arquivo. Não altera nem recria tabelas existentes.
-- Idempotente: CREATE TABLE IF NOT EXISTS e políticas com DROP/CREATE por nome.

create table if not exists public.notices (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  published_at timestamptz not null default now(),
  published_by uuid references auth.users(id)
);

create table if not exists public.team_media (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null,
  file_name text not null,
  mime_type text not null,
  file_size bigint not null check (file_size between 1 and 10485760),
  caption text not null default '',
  uploaded_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

alter table public.notices enable row level security;
alter table public.team_media enable row level security;

-- Comunicados: usuários autenticados podem ler; somente ADM pode escrever.
drop policy if exists sf_admin_all_notices on public.notices;
create policy sf_admin_all_notices
  on public.notices for all to authenticated
  using (public.is_sf_admin())
  with check (public.is_sf_admin());

drop policy if exists sf_notices_read_authenticated on public.notices;
create policy sf_notices_read_authenticated
  on public.notices for select to authenticated
  using (true);

-- Mídia: membros autenticados podem ler metadados; somente ADM gerencia.
drop policy if exists sf_admin_manage_team_media on public.team_media;
create policy sf_admin_manage_team_media
  on public.team_media for all to authenticated
  using (public.is_sf_admin())
  with check (public.is_sf_admin());

drop policy if exists sf_team_media_read_authenticated on public.team_media;
create policy sf_team_media_read_authenticated
  on public.team_media for select to authenticated
  using (true);

grant select, insert, update, delete on public.notices to authenticated;
grant select, insert, update, delete on public.team_media to authenticated;
