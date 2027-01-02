-- Schema v9: index untuk pembatasan laju berbasis security_logs.
-- Jalankan di Supabase > SQL Editor setelah schema.sql sampai schema-v8.sql.
-- Aman dijalankan ulang.

create index if not exists security_logs_rate_idx
  on public.security_logs (jenis, ip, created_at desc);

notify pgrst, 'reload schema';
