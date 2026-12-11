-- Santa Força 2.2.4 — cadastro automático da ficha do atleta
-- Execute ESTE ARQUIVO no SQL Editor do Supabase uma única vez.
-- Não apaga tabelas, atletas, treinos ou histórico. É seguro reexecutar.

begin;

-- Garante a coluna de vínculo usada pelo login do atleta.
alter table public.profiles
  add column if not exists athlete_id uuid
  references public.athletes(id) on delete set null;

create unique index if not exists profiles_athlete_id_unique
  on public.profiles(athlete_id) where athlete_id is not null;

-- Ao criar uma conta no Supabase Auth, o trigger cria o perfil e a ficha
-- esportiva na mesma transação e grava o vínculo profiles.athlete_id.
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

  insert into public.profiles (user_id, display_name, full_name, role)
  values (new.id, v_name, v_name, 'student')
  on conflict (user_id) do nothing;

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

revoke all on function public.sf_create_profile_for_auth_user()
  from public, anon, authenticated;

drop trigger if exists sf_auth_user_profile_created on auth.users;
create trigger sf_auth_user_profile_created
after insert on auth.users
for each row execute function public.sf_create_profile_for_auth_user();

commit;
