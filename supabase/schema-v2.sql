-- supabase/schema-v2.sql  (versi final, menggantikan isi file lama)
-- Jalankan SETELAH schema.sql di Supabase SQL Editor (proyek yang sama dengan .env.local).
-- Aman dijalankan berulang: semua policy memakai "drop policy if exists" lebih dulu.
-- Satu pengecualian "hanya penambahan": fungsi lama claim_purchase(text) dihapus.

-- ============================================================
-- 1) Izin tabel
--    RLS tetap membatasi baris; bagian ini hanya memberi izin dasar.
-- ============================================================

grant usage on schema public to anon, authenticated, service_role;

-- Server (secret key) perlu akses penuh; RLS tidak berlaku untuk service_role.
grant all on all tables in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;

-- Tutup dulu, lalu buka hanya yang dibutuhkan.
revoke all on public.profiles from anon, authenticated;
revoke all on public.daily_logs from anon, authenticated;
revoke all on public.purchases from anon, authenticated;

-- profiles: pengguna hanya boleh membaca (is_premium tidak bisa diubah dari klien).
grant select on public.profiles to authenticated;

-- daily_logs: pengguna login mengelola catatan miliknya (RLS membatasi ke barisnya).
grant select, insert, update, delete on public.daily_logs to authenticated;

-- purchases: tidak ada akses klien. Hanya server (service_role) dan fungsi security definer.

-- ============================================================
-- 2) Percobaan klaim (pembatas di database)
-- ============================================================

create table if not exists public.claim_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  attempted_at timestamptz not null default now(),
  sukses boolean not null
);

alter table public.claim_attempts enable row level security;
-- Tanpa policy: tidak ada akses klien. Hanya fungsi security definer.
revoke all on public.claim_attempts from anon, authenticated;

create index if not exists claim_attempts_user_time_idx
  on public.claim_attempts (user_id, attempted_at desc);

-- ============================================================
-- 3) Klaim akses: kode pesanan + email checkout
--    Mengembalikan 'ok' | 'gagal' | 'tunggu'.
--    Semua penyebab gagal (kode salah, email salah, sudah dipakai, email kosong)
--    menghasilkan 'gagal' yang sama, supaya penebak tidak bisa membedakannya.
-- ============================================================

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
begin
  v_uid := auth.uid();
  if v_uid is null then
    return 'gagal';
  end if;

  -- Pembatas: 5 percobaan gagal dalam 15 menit menahan akun itu sementara.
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

  -- Kunci baris agar dua klaim bersamaan tidak lolos keduanya.
  select id into v_purchase_id
    from public.purchases
   where ref_id = v_ref
     and claimed_by is null
     and lower(email) = v_email
   limit 1
   for update;

  if v_purchase_id is null then
    insert into public.claim_attempts (user_id, sukses) values (v_uid, false);
    return 'gagal';
  end if;

  update public.purchases
     set claimed_by = v_uid
   where id = v_purchase_id;

  -- Jadikan premium. Jika baris profil belum ada, buat sekalian.
  insert into public.profiles (id, email, is_premium)
  select u.id, u.email, true
    from auth.users u
   where u.id = v_uid
  on conflict (id) do update set is_premium = true;

  -- Jika profil gagal dibuat atau diubah, batalkan seluruh klaim (kode tidak hangus).
  if not found then
    raise exception 'profil tidak dapat diaktifkan';
  end if;

  insert into public.claim_attempts (user_id, sukses) values (v_uid, true);
  return 'ok';
end;
$$;

-- Tutup jalur lama (klaim hanya dengan kode).
drop function if exists public.claim_purchase(text);

revoke all on function public.claim_purchase(text, text) from public;
revoke all on function public.claim_purchase(text, text) from anon;
grant execute on function public.claim_purchase(text, text) to authenticated;

-- ============================================================
-- 4) Pengaturan premium: target khatam dan kebiasaan tambahan
-- ============================================================

create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  khatam_target_date date,
  khatam_total_pages integer not null default 604,
  kebiasaan text[] not null default '{}'::text[]
);

alter table public.user_settings enable row level security;

drop policy if exists "settings: baca milik sendiri" on public.user_settings;
create policy "settings: baca milik sendiri"
  on public.user_settings for select
  using (auth.uid() = user_id);

drop policy if exists "settings: tambah premium milik sendiri" on public.user_settings;
create policy "settings: tambah premium milik sendiri"
  on public.user_settings for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_premium = true
    )
  );

drop policy if exists "settings: ubah premium milik sendiri" on public.user_settings;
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

-- ============================================================
-- 5) Kebiasaan tambahan di daily_logs (hanya premium yang boleh mengisi)
-- ============================================================

alter table public.daily_logs
  add column if not exists extras jsonb not null default '{}'::jsonb;

-- Policy RESTRICTIVE menambah batasan di atas policy milik sendiri yang sudah ada.
drop policy if exists "log: extras hanya premium" on public.daily_logs;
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

drop policy if exists "log: extras update hanya premium" on public.daily_logs;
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

-- Pastikan service_role mencakup semua tabel, termasuk yang baru dibuat di atas.
grant all on all tables in schema public to service_role;

-- Minta Data API memuat ulang skema agar tabel dan kolom baru langsung terbaca.
notify pgrst, 'reload schema';

-- ============================================================
-- 6) Verifikasi (jalankan terpisah setelah skrip ini)
--    Hasil yang benar: semua true, kecuali anon_boleh = false dan akun_tanpa_profil = 0
-- ============================================================
-- select
--   to_regclass('public.user_settings') is not null as user_settings_ada,
--   exists (select 1 from information_schema.columns
--           where table_schema='public' and table_name='daily_logs' and column_name='extras') as kolom_extras_ada,
--   to_regclass('public.claim_attempts') is not null as claim_attempts_ada,
--   has_function_privilege('anon','public.claim_purchase(text,text)','execute') as anon_boleh,
--   has_function_privilege('authenticated','public.claim_purchase(text,text)','execute') as authenticated_boleh,
--   to_regprocedure('public.claim_purchase(text)') is null as fungsi_lama_hilang,
--   (select relrowsecurity from pg_class where relname = 'claim_attempts') as rls_claim_aktif,
--   (select relrowsecurity from pg_class where relname = 'user_settings') as rls_settings_aktif,
--   (select count(*) from auth.users u left join public.profiles p on p.id = u.id where p.id is null) as akun_tanpa_profil;