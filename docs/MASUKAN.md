# Query Masukan Pengguna

## 1. Daftar feedback baru
```sql
select id, user_id, jenis, nilai, pesan, boleh_dipublikasikan, nama_tampil, created_at
from public.feedback
where status = 'baru'
order by created_at desc;
```

## 2. Feedback siap kutip (`boleh_dipublikasikan = true` dan berstatus `'baru'`)
```sql
select id, jenis, nilai, pesan, nama_tampil, created_at
from public.feedback
where status = 'baru'
  and boleh_dipublikasikan = true
order by created_at desc;
```
