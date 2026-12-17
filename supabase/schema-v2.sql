-- schema-v2.sql
-- Tambahan v2: klaim aman (rate limit di DB, verifikasi email checkout).
-- Jalankan SETELAH schema.sql, di Supabase SQL editor. Aman dijalankan ulang.

-- 1. Tabel pencatat percobaan klaim -------------------------------------
create table if not exists public.claim_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  attempted_at timestamptz not null default now(),
  sukses boolean not null
);

alter table public.claim_attempts enable row level security;
-- Tanpa policy untuk klien: hanya fungsi security definer yang boleh mengakses.

-- Lapis kedua di samping RLS: klien tidak punya hak apa pun pada tabel ini.
revoke all on public.claim_attempts from anon, authenticated;

create index if not exists claim_attempts_user_time_idx
  on public.claim_attempts (user_id, attempted_at desc);

-- 2. Fungsi klaim -------------------------------------------------------
create or replace function public.claim_purchase(p_ref_id text, p_email text)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid;
  v_ref text;
  v_email text;
  v_failures integer;
  v_purchase_id uuid;
  v_profile_id uuid;
begin
  v_uid := auth.uid();
  if v_uid is null then
    return 'gagal';
  end if;

  -- Rate limit: maksimal 5 percobaan gagal per 15 menit per user.
  select count(*) into v_failures
    from public.claim_attempts
   where user_id = v_uid
     and sukses = false
     and attempted_at > now() - interval '15 minutes';

  if v_failures >= 5 then
    return 'tunggu';
  end if;

  v_ref := trim(coalesce(p_ref_id, ''));
  v_email := lower(trim(coalesce(p_email, '')));

  -- Semua kegagalan (kode salah, email salah, sudah dipakai, kosong)
  -- mengembalikan 'gagal' yang sama, supaya penebak tidak bisa membedakan.
  select id into v_purchase_id
    from public.purchases
   where ref_id = v_ref
     and claimed_by is null
     and lower(email) = v_email
   for update;

  if v_purchase_id is null then
    insert into public.claim_attempts (user_id, sukses) values (v_uid, false);
    return 'gagal';
  end if;

  -- Pastikan profil ada SEBELUM kode dipakai, agar kode tidak hangus
  -- kalau akun kebetulan tidak punya baris profil.
  select id into v_profile_id
    from public.profiles
   where id = v_uid
   for update;

  if v_profile_id is null then
    return 'gagal';
  end if;

  update public.purchases
     set claimed_by = v_uid
   where id = v_purchase_id;

  update public.profiles
     set is_premium = true
   where id = v_uid;

  insert into public.claim_attempts (user_id, sukses) values (v_uid, true);
  return 'ok';
end;
$$;

-- 3. Izin ---------------------------------------------------------------
-- Pengecualian "hanya penambahan": hapus jalur lama (klaim hanya dengan kode).
drop function if exists public.claim_purchase(text);

revoke all on function public.claim_purchase(text, text) from public;
revoke all on function public.claim_purchase(text, text) from anon;
grant execute on function public.claim_purchase(text, text) to authenticated;

-- CATATAN: tambahkan di sini baris "grant ... to authenticated, service_role"
-- untuk tabel lain yang sudah kamu jalankan sebelumnya, supaya urutannya tercatat.

-- 4. Verifikasi (jalankan manual; hasil benar: false, true, true, true) --
-- select
--   has_function_privilege('anon','public.claim_purchase(text,text)','execute') as anon_boleh,
--   has_function_privilege('authenticated','public.claim_purchase(text,text)','execute') as authenticated_boleh,
--   to_regprocedure('public.claim_purchase(text)') is null as fungsi_lama_hilang,
--   (select relrowsecurity from pg_class where relname='claim_attempts') as rls_aktif;

-- Cek akun tanpa profil (hasil benar: 0 baris):
-- select u.id from auth.users u left join public.profiles p on p.id = u.id where p.id is null;
-- 5. Pengaturan premium (target khatam + kebiasaan) ---------------------
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  khatam_target_date date,
  khatam_total_pages integer not null default 604,
  kebiasaan text[] not null default '{}'::text[]
);

alter table public.user_settings enable row level security;

create policy "settings: baca milik sendiri"
  on public.user_settings for select
  using (auth.uid() = user_id);

create policy "settings: tambah premium milik sendiri"
  on public.user_settings for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_premium = true
    )
  );

create policy "settings: ubah premium milik sendiri"
  on public.user_settings for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_premium = true
    )
  );

revoke all on public.user_settings from anon, authenticated;
grant select, insert, update on public.user_settings to authenticated;
grant all on public.user_settings to service_role;

-- 6. Kebiasaan tambahan di daily_logs ------------------------------------
alter table public.daily_logs
  add column if not exists extras jsonb not null default '{}'::jsonb;

-- Tolak penulisan extras oleh non-premium (RESTRICTIVE, menambah batasan).
create policy "log: extras hanya premium"
  on public.daily_logs as restrictive
  for insert
  with check (
    extras = '{}'::jsonb
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_premium = true
    )
  );

create policy "log: extras update hanya premium"
  on public.daily_logs as restrictive
  for update
  using (true)
  with check (
    extras = '{}'::jsonb
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_premium = true
    )
  );

grant all on public.daily_logs to service_role;
