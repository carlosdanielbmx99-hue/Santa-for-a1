-- Santa Força 1.5 — preparação de esquema para Supabase.
-- Este arquivo NÃO configura autenticação no frontend nem sincronização do app.
-- Execute apenas em um projeto Supabase próprio e revise as políticas antes de usar dados reais.
-- Não inserir senhas nem a chave service_role neste repositório.

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  role text not null check (role in ('admin','student')) default 'student',
  nickname text not null default '',
  full_name text not null default '',
  avatar_path text,
  jersey_number smallint check (jersey_number between 0 and 999),
  position text not null default '',
  bio varchar(240) not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Migração segura para instalações que já possuam a tabela profiles da versão anterior.
alter table public.profiles add column if not exists nickname text not null default '';
alter table public.profiles add column if not exists full_name text not null default '';
alter table public.profiles add column if not exists avatar_path text;
alter table public.profiles add column if not exists jersey_number smallint;
alter table public.profiles add column if not exists position text not null default '';
alter table public.profiles add column if not exists bio varchar(240) not null default '';
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

create or replace function public.is_sf_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.profiles where user_id = auth.uid() and role = 'admin'); $$;

alter table public.profiles enable row level security;
drop policy if exists "profile_read_self_or_admin" on public.profiles;
create policy "profile_read_self_or_admin" on public.profiles for select to authenticated
using (user_id = auth.uid() or public.is_sf_admin());
drop policy if exists "profile_update_admin" on public.profiles;
drop policy if exists "profile_update_self_or_admin" on public.profiles;
create policy "profile_update_self_or_admin" on public.profiles for update to authenticated
using (user_id = auth.uid() or public.is_sf_admin())
with check (user_id = auth.uid() or public.is_sf_admin());
revoke insert, delete on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
-- O usuário pode editar apenas os campos do próprio perfil. A coluna role
-- não recebe privilégio de UPDATE e continua controlada pelo administrador/servidor.
grant update (display_name, nickname, full_name, avatar_path, jersey_number, position, bio, updated_at) on public.profiles to authenticated;

-- Dados esportivos. A política administrativa é deliberadamente restrita a ADM.
create table if not exists public.athletes (
  id uuid primary key default gen_random_uuid(), name text not null,
  birth_date date, category text, modality text not null default 'Basquete',
  position text, height numeric, photo_path text, contact text, notes text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.trainings (
  id uuid primary key default gen_random_uuid(), title text not null,
  training_date date not null, training_time time, place text, focus text,
  archived_at timestamptz, created_at timestamptz not null default now()
);
create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(), training_id uuid not null references public.trainings(id) on delete restrict,
  athlete_id uuid not null references public.athletes(id) on delete restrict,
  status text not null check (status in ('present','absent')),
  marked_by uuid references auth.users(id), marked_at timestamptz not null default now(),
  unique(training_id, athlete_id)
);
create table if not exists public.games (
  id uuid primary key default gen_random_uuid(), opponent text not null,
  game_date date not null, game_time time, place text,
  home_score integer check (home_score between 0 and 300),
  away_score integer check (away_score between 0 and 300), roster jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create table if not exists public.notices (
  id uuid primary key default gen_random_uuid(), title text not null,
  body text not null, published_at timestamptz not null default now(),
  published_by uuid references auth.users(id)
);

-- Conversas: o tipo direct exige membro ADM; alunos não podem criar conversas entre si.
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('group','direct')),
  title text, created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(), archived_at timestamptz
);
create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(), left_at timestamptz,
  primary key(conversation_id,user_id)
);
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id),
  body text not null default '', attachment_path text,
  attachment_mime text, attachment_name text,
  created_at timestamptz not null default now(), edited_at timestamptz,
  deleted_at timestamptz,
  check (length(body) <= 8000)
);

create or replace function public.sf_is_conversation_member(target uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.conversation_members cm where cm.conversation_id=target and cm.user_id=auth.uid() and cm.left_at is null); $$;

-- Ativar RLS em todas as tabelas de domínio.
alter table public.athletes enable row level security;
alter table public.trainings enable row level security;
alter table public.attendance enable row level security;
alter table public.games enable row level security;
alter table public.notices enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;

-- Administração exclusiva para escrita e leitura dos registros esportivos.
do $$ declare t text; begin
  foreach t in array array['athletes','trainings','attendance','games','notices'] loop
    execute format('drop policy if exists %I on public.%I', 'sf_admin_all_'||t, t);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_sf_admin()) with check (public.is_sf_admin())', 'sf_admin_all_'||t, t);
  end loop;
end $$;

-- Membros veem somente conversas das quais participam; ADM gerencia conversas e membros.
drop policy if exists sf_conversation_member_read on public.conversations;
create policy sf_conversation_member_read on public.conversations for select to authenticated
using (public.is_sf_admin() or public.sf_is_conversation_member(id));
drop policy if exists sf_admin_conversation_manage on public.conversations;
create policy sf_admin_conversation_manage on public.conversations for all to authenticated
using (public.is_sf_admin()) with check (public.is_sf_admin());
drop policy if exists sf_members_read_membership on public.conversation_members;
create policy sf_members_read_membership on public.conversation_members for select to authenticated
using (user_id=auth.uid() or public.is_sf_admin() or public.sf_is_conversation_member(conversation_id));
drop policy if exists sf_admin_manage_membership on public.conversation_members;
create policy sf_admin_manage_membership on public.conversation_members for all to authenticated
using (public.is_sf_admin()) with check (public.is_sf_admin());
drop policy if exists sf_member_read_messages on public.messages;
create policy sf_member_read_messages on public.messages for select to authenticated
using (public.is_sf_admin() or public.sf_is_conversation_member(conversation_id));
drop policy if exists sf_member_send_messages on public.messages;
create policy sf_member_send_messages on public.messages for insert to authenticated
with check (sender_id=auth.uid() and public.sf_is_conversation_member(conversation_id));
drop policy if exists sf_sender_update_message on public.messages;
create policy sf_sender_update_message on public.messages for update to authenticated
using (sender_id=auth.uid() or public.is_sf_admin())
with check (sender_id=auth.uid() or public.is_sf_admin());
drop policy if exists sf_sender_delete_message on public.messages;
create policy sf_sender_delete_message on public.messages for delete to authenticated
using (sender_id=auth.uid() or public.is_sf_admin());

-- ATENÇÃO: ainda é necessário implementar trigger/validação transacional para impedir
-- criação de conversa direct sem ADM e para impor exatamente um ADM + um aluno.
-- Também é necessário criar bucket privado no Storage, políticas de objetos,
-- limites de tamanho/MIME, validação de membership e limpeza de anexos órfãos.
-- O frontend atual não usa estas tabelas nem realiza chamadas Supabase.


-- ============================================================
-- MIGRAÇÃO 2.1 — módulos avançados do Santa Força
-- Este esquema é preparação. O frontend de demonstração ainda usa localStorage.
-- Execute em ambiente de teste e revise consentimento/acesso antes de dados reais.
-- ============================================================

-- Vincula opcionalmente uma conta autenticada ao cadastro esportivo do atleta.
alter table public.profiles add column if not exists athlete_id uuid references public.athletes(id) on delete set null;
create unique index if not exists profiles_athlete_id_unique on public.profiles(athlete_id) where athlete_id is not null;

create or replace function public.sf_owns_athlete(target uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.profiles p where p.user_id = auth.uid() and p.athlete_id = target and p.role = 'student'); $$;

-- Competições e associação de partidas.
create table if not exists public.competitions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  season text not null default '',
  format text not null default 'Fase de grupos',
  status text not null default 'Programada' check (status in ('Programada','Em andamento','Encerrada')),
  teams text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.games add column if not exists competition_id uuid references public.competitions(id) on delete set null;
alter table public.games add column if not exists status text not null default 'Agendada';
alter table public.games add column if not exists current_period text not null default '';

-- Estatísticas individuais vinculadas à partida e ao atleta.
create table if not exists public.player_game_stats (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  game_id uuid references public.games(id) on delete set null,
  game_date date not null default current_date,
  points smallint not null default 0 check (points between 0 and 200),
  assists smallint not null default 0 check (assists between 0 and 100),
  rebounds smallint not null default 0 check (rebounds between 0 and 100),
  steals smallint not null default 0 check (steals between 0 and 50),
  blocks smallint not null default 0 check (blocks between 0 and 50),
  fouls smallint not null default 0 check (fouls between 0 and 10),
  field_goals_made smallint not null default 0,
  field_goals_attempted smallint not null default 0,
  threes_made smallint not null default 0,
  threes_attempted smallint not null default 0,
  created_at timestamptz not null default now(),
  check (field_goals_made <= field_goals_attempted),
  check (threes_made <= threes_attempted)
);
create index if not exists player_game_stats_athlete_date_idx on public.player_game_stats(athlete_id, game_date desc);

-- Avaliações esportivas: tratar como dados restritos, não como diagnóstico médico.
create table if not exists public.physical_assessments (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  measured_on date not null default current_date,
  height_cm numeric(5,1) check (height_cm between 80 and 240),
  weight_kg numeric(5,1) check (weight_kg between 20 and 250),
  wingspan_cm numeric(5,1) check (wingspan_cm between 80 and 260),
  vertical_jump_cm numeric(5,1) check (vertical_jump_cm between 0 and 120),
  sprint_20m_seconds numeric(5,2) check (sprint_20m_seconds between 1 and 30),
  agility_seconds numeric(5,2) check (agility_seconds between 1 and 60),
  notes varchar(400) not null default '',
  recorded_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.training_plans (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  position text not null default 'Todas as posições',
  goal text not null default 'Fundamentos',
  sessions_per_week smallint not null default 3 check (sessions_per_week between 1 and 7),
  session_notes text not null default '',
  exercise_ids jsonb not null default '[]'::jsonb,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.exercise_library (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  modality text not null default 'Basquete',
  category text not null,
  duration text not null default '',
  positions text not null default 'Todas',
  description text not null default '',
  video_url text,
  video_path text,
  is_published boolean not null default true,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.team_lineups (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  starters uuid[] not null,
  bench uuid[] not null default '{}',
  game_id uuid references public.games(id) on delete set null,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  check (cardinality(starters) = 5)
);

create table if not exists public.tactical_plays (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  markers jsonb not null default '[]'::jsonb,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.sf_reminders (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  kind text not null default 'Outro',
  remind_at timestamptz not null,
  body text not null default '',
  athlete_id uuid references public.athletes(id) on delete cascade,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- Metadados dos arquivos. O binário deve ficar em bucket privado do Supabase Storage.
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
create table if not exists public.team_documents (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null,
  file_name text not null,
  mime_type text not null,
  file_size bigint not null check (file_size between 1 and 10485760),
  description text not null default '',
  uploaded_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- Placar ao vivo persistente e eventos para reconstrução do andamento da partida.
create table if not exists public.game_score_events (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  side text not null check (side in ('home','away')),
  points smallint not null check (points in (1,2,3,-1)),
  period text not null default '',
  athlete_id uuid references public.athletes(id) on delete set null,
  recorded_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- RLS das novas tabelas.
do $$ declare t text; begin
  foreach t in array array['competitions','player_game_stats','physical_assessments','training_plans','exercise_library','team_lineups','tactical_plays','sf_reminders','team_media','team_documents','game_score_events'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- O administrador gerencia todos os registros esportivos novos.
do $$ declare t text; begin
  foreach t in array array['competitions','player_game_stats','physical_assessments','training_plans','team_lineups','tactical_plays','sf_reminders','team_media','team_documents','game_score_events'] loop
    execute format('drop policy if exists sf_admin_manage_%I on public.%I', t, t);
    execute format('create policy sf_admin_manage_%I on public.%I for all to authenticated using (public.is_sf_admin()) with check (public.is_sf_admin())', t, t);
  end loop;
end $$;

-- Atletas leem somente as próprias estatísticas e avaliações; ADM tem acesso geral.
drop policy if exists sf_stats_read_self_or_admin on public.player_game_stats;
create policy sf_stats_read_self_or_admin on public.player_game_stats for select to authenticated
using (public.is_sf_admin() or public.sf_owns_athlete(athlete_id));
drop policy if exists sf_assessments_read_self_or_admin on public.physical_assessments;
create policy sf_assessments_read_self_or_admin on public.physical_assessments for select to authenticated
using (public.is_sf_admin() or public.sf_owns_athlete(athlete_id));

-- Biblioteca de exercícios é visível a usuários autenticados; apenas ADM altera.
drop policy if exists sf_exercises_read_authenticated on public.exercise_library;
create policy sf_exercises_read_authenticated on public.exercise_library for select to authenticated
using (is_published or public.is_sf_admin());
drop policy if exists sf_exercises_manage_admin on public.exercise_library;
create policy sf_exercises_manage_admin on public.exercise_library for all to authenticated
using (public.is_sf_admin()) with check (public.is_sf_admin());

-- Planos, escalações e jogadas são visíveis aos membros autenticados.
 drop policy if exists sf_plans_read_authenticated on public.training_plans;
create policy sf_plans_read_authenticated on public.training_plans for select to authenticated using (true);
drop policy if exists sf_lineups_read_authenticated on public.team_lineups;
create policy sf_lineups_read_authenticated on public.team_lineups for select to authenticated using (true);
drop policy if exists sf_plays_read_authenticated on public.tactical_plays;
create policy sf_plays_read_authenticated on public.tactical_plays for select to authenticated using (true);
drop policy if exists sf_competitions_read_authenticated on public.competitions;
create policy sf_competitions_read_authenticated on public.competitions for select to authenticated using (true);
drop policy if exists sf_score_events_read_authenticated on public.game_score_events;
create policy sf_score_events_read_authenticated on public.game_score_events for select to authenticated using (true);

-- Conteúdo de mídia/documentos só para contas autenticadas; upload continua exclusivo do ADM.
drop policy if exists sf_team_media_read_authenticated on public.team_media;
create policy sf_team_media_read_authenticated on public.team_media for select to authenticated using (true);
drop policy if exists sf_team_documents_read_authenticated on public.team_documents;
create policy sf_team_documents_read_authenticated on public.team_documents for select to authenticated using (true);

-- Lembretes: administrador cria; cada atleta vê lembretes gerais ou endereçados à sua ficha.
drop policy if exists sf_reminders_read_target on public.sf_reminders;
create policy sf_reminders_read_target on public.sf_reminders for select to authenticated
using (public.is_sf_admin() or athlete_id is null or public.sf_owns_athlete(athlete_id));

-- Bucket privado. As tabelas team_media/team_documents guardam o caminho e metadados.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sf-team-media','sf-team-media',false,52428800,array['image/jpeg','image/png','image/webp','application/pdf','text/plain','video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set public=false, file_size_limit=52428800, allowed_mime_types=array['image/jpeg','image/png','image/webp','application/pdf','text/plain','video/mp4','video/webm','video/quicktime'];
drop policy if exists sf_private_media_read_members on storage.objects;
create policy sf_private_media_read_members on storage.objects for select to authenticated
using (
  bucket_id='sf-team-media' and (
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
create policy sf_private_media_write_admin on storage.objects for insert to authenticated with check (bucket_id='sf-team-media' and public.is_sf_admin());
drop policy if exists sf_private_media_update_admin on storage.objects;
create policy sf_private_media_update_admin on storage.objects for update to authenticated using (bucket_id='sf-team-media' and public.is_sf_admin()) with check (bucket_id='sf-team-media' and public.is_sf_admin());
drop policy if exists sf_private_media_delete_admin on storage.objects;
create policy sf_private_media_delete_admin on storage.objects for delete to authenticated using (bucket_id='sf-team-media' and public.is_sf_admin());


-- ============================================================
-- MIGRAÇÃO 2.2.0 — papéis separados e provisionamento seguro
-- ADM = role 'admin'; ATLETA = role 'student'.
-- O seletor da tela apenas escolhe o fluxo: a autorização é conferida neste banco.
-- ============================================================

-- Todo usuário Auth recém-criado começa como aluno/atleta. A metadata enviada
-- pelo cliente nunca escolhe o papel. O ADM deve ser promovido manualmente
-- pelo proprietário do projeto no SQL Editor, após criar a conta no Auth.
create or replace function public.sf_create_profile_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_athlete_id uuid;
  v_role text;
begin
  v_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Novo atleta'
  );

  -- O perfil é criado pelo servidor; o cliente nunca escolhe o papel.
  insert into public.profiles (user_id, display_name, full_name, role)
  values (new.id, v_name, v_name, 'student')
  on conflict (user_id) do nothing;

  -- Toda conta student recebe uma ficha esportiva e vínculo automático.
  select coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(p.display_name), ''), v_name),
         p.athlete_id, p.role
    into v_name, v_athlete_id, v_role
    from public.profiles p
   where p.user_id = new.id;

  if v_role = 'student' and v_athlete_id is null then
    insert into public.athletes (name) values (v_name) returning id into v_athlete_id;
    update public.profiles
       set athlete_id = v_athlete_id, updated_at = now()
     where user_id = new.id and role = 'student' and athlete_id is null;
  end if;

  return new;
end;
$$;
revoke all on function public.sf_create_profile_for_auth_user() from public, anon, authenticated;
drop trigger if exists sf_auth_user_profile_created on auth.users;
create trigger sf_auth_user_profile_created
after insert on auth.users
for each row execute function public.sf_create_profile_for_auth_user();

-- Leitura limitada para a conta do próprio atleta. Escrita de fichas continua ADM.
drop policy if exists sf_athlete_read_own_record on public.athletes;
create policy sf_athlete_read_own_record on public.athletes
for select to authenticated
using (public.is_sf_admin() or public.sf_owns_athlete(id));

-- Atletas autenticados podem consultar agenda, jogos e comunicados publicados;
-- as operações de escrita continuam protegidas pela política administrativa.
drop policy if exists sf_trainings_read_authenticated on public.trainings;
create policy sf_trainings_read_authenticated on public.trainings
for select to authenticated using (true);
drop policy if exists sf_games_read_authenticated on public.games;
create policy sf_games_read_authenticated on public.games
for select to authenticated using (true);
drop policy if exists sf_notices_read_authenticated on public.notices;
create policy sf_notices_read_authenticated on public.notices
for select to authenticated using (true);
drop policy if exists sf_attendance_read_self_or_admin on public.attendance;
create policy sf_attendance_read_self_or_admin on public.attendance
for select to authenticated
using (public.is_sf_admin() or public.sf_owns_athlete(athlete_id));

-- O cliente autenticado nunca recebe INSERT/UPDATE de role ou athlete_id.
revoke insert, delete on public.profiles from anon, authenticated;
revoke update (role, athlete_id, user_id) on public.profiles from anon, authenticated;

-- Exemplos MANUAIS para executar apenas depois de criar cada conta em Authentication > Users.
-- Promover o ADM (substituir pelo UUID real da conta criada):
-- update public.profiles set role='admin' where user_id='UUID_DA_CONTA_ADMIN';
-- Vincular uma conta atleta à ficha esportiva correspondente:
-- update public.profiles set athlete_id='UUID_DA_FICHA_ATHLETE'
-- where user_id='UUID_DA_CONTA_ATLETA' and role='student';
