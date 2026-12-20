-- Schema v3: tabel feedback dan index tambahan purchases
-- Aman dijalankan ulang.

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  jenis text not null check (jenis in ('testimoni', 'saran')),
  pesan text not null check (char_length(pesan) between 10 and 600),
  nilai smallint check (nilai between 1 and 5),
  boleh_dipublikasikan boolean not null default false,
  nama_tampil text check (nama_tampil is null or char_length(nama_tampil) <= 40),
  status text not null default 'baru' check (status in ('baru', 'disetujui', 'ditolak')),
  created_at timestamptz not null default now()
);

create index if not exists feedback_user_created_idx
  on public.feedback (user_id, created_at desc);

alter table public.feedback enable row level security;

drop policy if exists "feedback_select_own" on public.feedback;
create policy "feedback_select_own"
  on public.feedback
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "feedback_insert_own" on public.feedback;
create policy "feedback_insert_own"
  on public.feedback
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and status = 'baru'
    and (
      select count(*)
      from public.feedback f
      where f.user_id = auth.uid()
        and f.created_at >= now() - interval '1 day'
    ) < 3
  );

revoke all on public.feedback from anon, authenticated;
grant select, insert on public.feedback to authenticated;
grant all on public.feedback to service_role;

create index if not exists purchases_lower_email_idx
  on public.purchases (lower(email));

create index if not exists purchases_claimed_by_idx
  on public.purchases (claimed_by);
