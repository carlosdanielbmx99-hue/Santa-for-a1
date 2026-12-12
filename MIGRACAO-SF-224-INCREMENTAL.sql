-- Santa Força 2.2.4 — migração incremental (não apaga registros nem tabelas).
-- Leia antes de executar. Não substitui o schema original e não usa service_role no frontend.
begin;

alter table public.profiles add column if not exists birth_date date;
alter table public.profiles add column if not exists contact text;
alter table public.athletes add column if not exists height numeric(5,2);
alter table public.athletes add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.athletes add column if not exists updated_at timestamptz not null default now();
create unique index if not exists athletes_user_id_unique on public.athletes(user_id) where user_id is not null;

-- Configurações compartilhadas do projeto; limite NULL significa sem limite.
create table if not exists public.sf_project_settings (
  id boolean primary key default true check (id),
  project_name text not null default 'Santa Força',
  project_description text not null default '',
  athlete_limit integer null check (athlete_limit is null or athlete_limit >= 0),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);
insert into public.sf_project_settings(id) values(true) on conflict(id) do nothing;
alter table public.sf_project_settings enable row level security;
drop policy if exists sf_project_settings_read_auth on public.sf_project_settings;
create policy sf_project_settings_read_auth on public.sf_project_settings for select to authenticated using (true);
drop policy if exists sf_project_settings_admin_write on public.sf_project_settings;
create policy sf_project_settings_admin_write on public.sf_project_settings for all to authenticated
using (public.is_sf_admin()) with check (public.is_sf_admin());
grant select on public.sf_project_settings to authenticated;
grant insert, update on public.sf_project_settings to authenticated;

-- Metadados informados no cadastro passam para o perfil e para a ficha vinculada.
create or replace function public.sf_create_profile_for_auth_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_name text;
  v_athlete_id uuid;
  v_role text;
  v_birth date;
  v_contact text;
  v_limit integer;
  v_count integer;
begin
  v_name := coalesce(nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''), nullif(split_part(coalesce(new.email,''),'@',1),''), 'Novo atleta');
  v_birth := nullif(new.raw_user_meta_data ->> 'birth_date','')::date;
  v_contact := nullif(btrim(new.raw_user_meta_data ->> 'contact'),'');
  insert into public.profiles(user_id,display_name,full_name,role,birth_date,contact)
  values(new.id,v_name,v_name,'student',v_birth,v_contact)
  on conflict(user_id) do update set
    display_name=coalesce(nullif(public.profiles.display_name,''),excluded.display_name),
    full_name=coalesce(nullif(public.profiles.full_name,''),excluded.full_name),
    birth_date=coalesce(public.profiles.birth_date,excluded.birth_date),
    contact=coalesce(public.profiles.contact,excluded.contact), updated_at=now();
  select coalesce(nullif(btrim(p.full_name),''),nullif(btrim(p.display_name),''),v_name),p.athlete_id,p.role
    into v_name,v_athlete_id,v_role from public.profiles p where p.user_id=new.id;
  if v_role='student' and v_athlete_id is null then
    select athlete_limit into v_limit from public.sf_project_settings where id=true;
    select count(*) into v_count from public.athletes;
    if v_limit is not null and v_limit > 0 and v_count >= v_limit then
      raise exception 'O limite de atletas do projeto foi atingido.';
    end if;
    insert into public.athletes(name,birth_date,contact,user_id)
    values(v_name,v_birth,v_contact,new.id) returning id into v_athlete_id;
    update public.profiles set athlete_id=v_athlete_id,updated_at=now()
    where user_id=new.id and role='student' and athlete_id is null;
  elsif v_role='student' and v_athlete_id is not null then
    update public.athletes set user_id=coalesce(user_id,new.id), birth_date=coalesce(birth_date,v_birth), contact=coalesce(contact,v_contact)
    where id=v_athlete_id and (user_id is null or user_id=new.id);
  end if;
  return new;
end; $$;
revoke all on function public.sf_create_profile_for_auth_user() from public,anon,authenticated;
drop trigger if exists sf_auth_user_profile_created on auth.users;
create trigger sf_auth_user_profile_created after insert on auth.users
for each row execute function public.sf_create_profile_for_auth_user();

-- Publica tabelas no Realtime se ainda não estiverem publicadas.
do $$ begin
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='messages') then
    alter publication supabase_realtime add table public.messages;
  end if;
exception when undefined_object then null; end $$;
commit;
