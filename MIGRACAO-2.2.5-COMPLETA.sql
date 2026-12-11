-- Santa Força 2.2.5 — Migração Incremental Completa
-- Preserva todos os dados, contas, treinos, chamadas e histórico existentes.

begin;

-- 1. Colunas complementares na ficha de atletas (altura e dados esportivos)
alter table public.athletes
  add column if not exists height_cm numeric(5,1) check (height_cm is null or (height_cm between 80 and 250)),
  add column if not exists position text not null default '',
  add column if not exists jersey_number smallint check (jersey_number is null or (jersey_number between 0 and 999)),
  add column if not exists games_played integer not null default 0,
  add column if not exists points_total integer not null default 0,
  add column if not exists assists_total integer not null default 0,
  add column if not exists rebounds_total integer not null default 0;

-- Garantir coluna de vínculo em profiles
alter table public.profiles
  add column if not exists athlete_id uuid references public.athletes(id) on delete set null;

create unique index if not exists profiles_athlete_id_unique
  on public.profiles(athlete_id) where athlete_id is not null;

-- 2. Tabela compartilhada de configurações do projeto (limite de atletas e metadados)
create table if not exists public.project_settings (
  id text primary key default 'default',
  project_name text not null default 'Santa Força',
  project_description text not null default 'Projeto esportivo social · Esporte, oportunidade e transformação.',
  max_athletes integer check (max_athletes is null or max_athletes >= 1), -- NULL = Sem limite
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);

insert into public.project_settings (id, project_name, project_description, max_athletes)
values ('default', 'Santa Força', 'Projeto esportivo social · Esporte, oportunidade e transformação.', null)
on conflict (id) do nothing;

alter table public.project_settings enable row level security;

drop policy if exists sf_project_settings_read_all on public.project_settings;
create policy sf_project_settings_read_all
  on public.project_settings for select to anon, authenticated
  using (true);

drop policy if exists sf_project_settings_admin_write on public.project_settings;
create policy sf_project_settings_admin_write
  on public.project_settings for all to authenticated
  using (public.is_sf_admin())
  with check (public.is_sf_admin());

grant select on public.project_settings to anon, authenticated;
grant insert, update on public.project_settings to authenticated;

-- 3. Função segura de verificação de vagas disponíveis (usada no cadastro público e trigger)
create or replace function public.sf_check_athlete_capacity()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when (select max_athletes from public.project_settings where id = 'default') is null then true
    else (select count(*) from public.athletes) < (select max_athletes from public.project_settings where id = 'default')
  end;
$$;

grant execute on function public.sf_check_athlete_capacity() to anon, authenticated;

-- 4. Trigger atualizado de cadastro automático (nome, data de nascimento, contato e validação de limite)
create or replace function public.sf_create_profile_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_nickname text;
  v_birth_raw text;
  v_birth_date date;
  v_contact text;
  v_athlete_id uuid;
  v_role text;
  v_max integer;
  v_count bigint;
begin
  v_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Novo atleta'
  );
  v_nickname := coalesce(nullif(btrim(new.raw_user_meta_data ->> 'nickname'), ''), '');
  v_contact := nullif(btrim(new.raw_user_meta_data ->> 'contact'), '');
  v_birth_raw := nullif(btrim(new.raw_user_meta_data ->> 'birth_date'), '');

  if v_birth_raw ~ '^\d{4}-\d{2}-\d{2}$' then
    v_birth_date := v_birth_raw::date;
  else
    v_birth_date := null;
  end if;

  insert into public.profiles (user_id, display_name, full_name, nickname, role)
  values (new.id, coalesce(nullif(v_nickname, ''), v_name), v_name, v_nickname, 'student')
  on conflict (user_id) do update
    set full_name = coalesce(nullif(public.profiles.full_name, ''), excluded.full_name),
        display_name = coalesce(nullif(public.profiles.display_name, ''), excluded.display_name),
        nickname = coalesce(nullif(public.profiles.nickname, ''), excluded.nickname),
        updated_at = now();

  select coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(p.display_name), ''), v_name),
         p.athlete_id, p.role
    into v_name, v_athlete_id, v_role
    from public.profiles p
   where p.user_id = new.id;

  if v_role = 'student' and v_athlete_id is null then
    -- Valida capacidade máxima configurada no banco
    select max_athletes into v_max from public.project_settings where id = 'default';
    if v_max is not null then
      select count(*) into v_count from public.athletes;
      if v_count >= v_max then
        raise exception 'Limite máximo de % atletas atingido no projeto.', v_max;
      end if;
    end if;

    insert into public.athletes (name, birth_date, contact, category)
    values (v_name, v_birth_date, v_contact, 'A definir')
    returning id into v_athlete_id;

    update public.profiles
       set athlete_id = v_athlete_id, updated_at = now()
     where user_id = new.id and role = 'student' and athlete_id is null;
  end if;

  return new;
end;
$$;

revoke all on function public.sf_create_profile_for_auth_user()
  from public, anon, authenticated;

drop trigger if exists sf_auth_user_profile_created on auth.users;
create trigger sf_auth_user_profile_created
after insert on auth.users
for each row execute function public.sf_create_profile_for_auth_user();

-- 5. Estrutura e Políticas RLS do Chat ao Vivo (reutilizando conversations, conversation_members e messages)
-- Canal geral fixo da equipe para sincronização imediata entre atletas e ADM
insert into public.conversations (id, kind, title, created_by)
select '00000000-0000-0000-0000-000000000001'::uuid, 'group', 'Grupo Geral · Santa Força', u.id
from auth.users u
limit 1
on conflict (id) do nothing;

-- Permite que qualquer membro autenticado leia e envie mensagens no Grupo Geral,
-- enquanto conversas 'direct' permanecem restritas aos participantes (ADM + Atleta).
drop policy if exists sf_conversation_member_read on public.conversations;
create policy sf_conversation_member_read
  on public.conversations for select to authenticated
  using (
    id = '00000000-0000-0000-0000-000000000001'::uuid
    or public.is_sf_admin()
    or public.sf_is_conversation_member(id)
  );

drop policy if exists sf_member_read_messages on public.messages;
create policy sf_member_read_messages
  on public.messages for select to authenticated
  using (
    conversation_id = '00000000-0000-0000-0000-000000000001'::uuid
    or public.is_sf_admin()
    or public.sf_is_conversation_member(conversation_id)
  );

drop policy if exists sf_member_send_messages on public.messages;
create policy sf_member_send_messages
  on public.messages for insert to authenticated
  with check (
    sender_id = auth.uid()
    and (
      conversation_id = '00000000-0000-0000-0000-000000000001'::uuid
      or public.is_sf_admin()
      or public.sf_is_conversation_member(conversation_id)
    )
  );

-- Permite leitura básica de nomes em profiles para identificar remetentes no chat
drop policy if exists sf_profiles_chat_sender_read on public.profiles;
create policy sf_profiles_chat_sender_read
  on public.profiles for select to authenticated
  using (true);

-- Habilita Realtime nas tabelas de chat e configurações
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'athletes'
  ) then
    alter publication supabase_realtime add table public.athletes;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'project_settings'
  ) then
    alter publication supabase_realtime add table public.project_settings;
  end if;
end $$;

commit;
