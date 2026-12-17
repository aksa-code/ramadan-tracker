-- Skema Supabase: Tracker Ibadah Ramadan (MVP)
-- Jalankan di Supabase > SQL Editor

-- 1) Profil pengguna + status premium
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  is_premium boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2) Pembelian dari Lynk.id (hanya ditulis oleh server lewat service role)
create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  ref_id text unique not null,        -- refId dari webhook Lynk
  message_id text unique,             -- cegah webhook diproses dua kali
  email text,
  amount bigint,
  product text,
  claimed_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- 3) Catatan ibadah harian
create table public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  prayers jsonb not null default '{}'::jsonb, -- {"subuh":true,"dzuhur":false,...}
  fasting boolean not null default false,
  tilawah_pages int not null default 0,
  note text,
  unique (user_id, log_date)
);

-- RLS
alter table public.profiles enable row level security;
alter table public.purchases enable row level security;
alter table public.daily_logs enable row level security;

-- Pengguna hanya boleh MEMBACA profilnya; tidak ada policy update,
-- jadi is_premium tidak bisa diubah dari sisi klien.
create policy "profil: baca milik sendiri"
  on public.profiles for select
  using (auth.uid() = id);

-- purchases: tanpa policy = tertutup untuk klien (service role tetap bisa akses)

create policy "log: baca milik sendiri"
  on public.daily_logs for select
  using (auth.uid() = user_id);

create policy "log: tambah milik sendiri"
  on public.daily_logs for insert
  with check (auth.uid() = user_id);

create policy "log: ubah milik sendiri"
  on public.daily_logs for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "log: hapus milik sendiri"
  on public.daily_logs for delete
  using (auth.uid() = user_id);

-- Buat profil otomatis saat daftar; jika email sudah punya pembelian, langsung premium
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_purchase uuid;
begin
  select id into v_purchase
  from public.purchases
  where lower(email) = lower(new.email) and claimed_by is null
  order by created_at
  limit 1;

  insert into public.profiles (id, email, is_premium)
  values (new.id, new.email, v_purchase is not null);

  if v_purchase is not null then
    update public.purchases set claimed_by = new.id where id = v_purchase;
  end if;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Klaim manual: dipakai jika email checkout Lynk beda dengan email login
create or replace function public.claim_purchase(p_ref_id text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then
    return false;
  end if;

  update public.purchases
     set claimed_by = auth.uid()
   where ref_id = p_ref_id and claimed_by is null
   returning id into v_id;

  if v_id is null then
    return false;
  end if;

  update public.profiles set is_premium = true where id = auth.uid();
  return true;
end;
$$;

revoke all on function public.claim_purchase(text) from public;
grant execute on function public.claim_purchase(text) to authenticated;
