-- Schema v7: jenis kelamin profil untuk membatasi pilihan kondisi haid.
-- Jalankan di Supabase > SQL Editor setelah schema.sql dan migrasi lain.
-- Aman dijalankan ulang.

alter table public.profiles
  add column if not exists gender text
  check (gender is null or gender in ('laki', 'perempuan'));

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_gender text;
begin
  v_gender := new.raw_user_meta_data->>'gender';
  if v_gender not in ('laki', 'perempuan') then
    v_gender := null;
  end if;

  insert into public.profiles (id, email, gender)
  values (new.id, new.email, v_gender)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.cek_kondisi_haid()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.condition = 'haid' and exists (
    select 1 from public.profiles p
    where p.id = new.user_id and p.gender = 'laki'
  ) then
    raise exception 'Kondisi haid hanya untuk profil perempuan.'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists daily_logs_cek_kondisi on public.daily_logs;
create trigger daily_logs_cek_kondisi
  before insert or update of condition, user_id on public.daily_logs
  for each row execute function public.cek_kondisi_haid();

notify pgrst, 'reload schema';
