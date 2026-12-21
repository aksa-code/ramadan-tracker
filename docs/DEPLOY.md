# Panduan Deploy

## Syarat Server
- Node.js 20+
- Build: `npm run build`
- Start: `npm run start`

## Environment Variables
Lihat `.env.example`:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `LYNK_MERCHANT_KEY`
- `NEXT_PUBLIC_LYNK_URL` (opsional, untuk tombol beli di `/klaim`)
- `PING_SECRET` (untuk `/api/ping`)

## Pengaturan Supabase
1. **Site URL & Redirect URLs**: di Authentication > URL Configuration, isi Site URL dengan domain aplikasi dan tambahkan `<domain>/auth/callback` serta `<domain>/auth/reset` ke Redirect URLs.
2. **Provider Email**: aktifkan Email di Authentication > Providers dan biarkan **Confirm email** menyala agar email pengguna terverifikasi (dipakai untuk mencocokkan premium). Pengguna lama yang masih pakai magic link bisa memakai "Lupa kata sandi?" untuk membuat kata sandi.
3. **SMTP sendiri**: login tidak lagi mengirim email; email hanya dikirim saat verifikasi pendaftaran dan atur ulang kata sandi. Atur Custom SMTP (gratis, misalnya Brevo atau Resend) agar kedua email itu tidak terkena batas bawaan Supabase (2 email/jam).
3. **Rate Limits**: sesuaikan batas di Authentication > Rate Limits sesuai kebutuhan trafik.
4. **Peringatan Supabase Free**: proyek Free dijeda otomatis setelah 7 hari tanpa aktivitas dan tidak memiliki backup otomatis. Jalankan `npm run backup` secara berkala.

## Penjadwal Harian (`/api/ping`)
Untuk menjaga proyek Supabase tetap aktif, panggil `GET <domain>/api/ping` setiap hari lewat penjadwal (cron) dengan header:
`x-ping-secret: <PING_SECRET>`

## Urutan Setup Lynk
1. Deploy aplikasi terlebih dahulu.
2. Simpan URL webhook `<domain>/api/lynk-webhook` di dashboard Lynk.
3. Ambil Merchant Key dari Lynk.
4. Isi `LYNK_MERCHANT_KEY` (dan `NEXT_PUBLIC_LYNK_URL` jika ada) di environment server.
5. Deploy ulang aplikasi.
6. Uji satu transaksi untuk memastikan webhook dan klaim berjalan.
