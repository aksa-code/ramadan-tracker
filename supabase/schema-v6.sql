-- Schema v6: kondisi harian (haid/sakit) agar hari tidak dianggap kosong.
-- Aman dijalankan ulang.

alter table public.daily_logs
  add column if not exists condition text
  check (condition is null or condition in ('haid', 'sakit'));

notify pgrst, 'reload schema';
