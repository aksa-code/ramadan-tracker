-- Schema v4: pelacakan bacaan Al-Quran untuk akun premium
-- Aman dijalankan ulang.

create table if not exists public.quran_reads (
  user_id uuid not null references auth.users(id) on delete cascade,
  read_date date not null,
  page integer not null check (page between 1 and 604),
  created_at timestamptz not null default now(),
  primary key (user_id, read_date, page)
);

alter table public.quran_reads enable row level security;

drop policy if exists "quran: premium milik sendiri" on public.quran_reads;
create policy "quran: premium milik sendiri"
  on public.quran_reads
  for all
  to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_premium = true
    )
  )
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_premium = true
    )
  );

revoke all on public.quran_reads from anon, authenticated;
grant select, insert, delete on public.quran_reads to authenticated;
grant all on public.quran_reads to service_role;

notify pgrst, 'reload schema';
