-- Schema v8: log login dan keamanan untuk panel admin.
-- Jalankan di Supabase > SQL Editor setelah schema.sql dan migrasi lain.
-- Aman dijalankan ulang.

create table if not exists public.security_logs (
  id uuid primary key default gen_random_uuid(),
  jenis text not null,
  email text,
  user_id uuid references auth.users(id) on delete set null,
  sukses boolean not null default true,
  ip text,
  user_agent text,
  detail text,
  created_at timestamptz not null default now()
);

create index if not exists security_logs_created_idx
  on public.security_logs (created_at desc);

create index if not exists security_logs_jenis_created_idx
  on public.security_logs (jenis, created_at desc);

alter table public.security_logs enable row level security;

-- Tidak ada policy: hanya server (service_role) yang membaca dan menulis.
revoke all on public.security_logs from anon, authenticated;
grant all on public.security_logs to service_role;

notify pgrst, 'reload schema';
