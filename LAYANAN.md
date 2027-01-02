# Referensi Layanan untuk Web yang Sudah Ada

Sumber: video Tri Wicaksono (teks di layar), dicek ulang ke informasi web per 30 Desember 2026.
Harga dan limit bisa berubah. Sebelum memasang library, cek dokumentasi resmi terbaru.

## Tugas agen
Web ini sudah jadi. Periksa dulu kodenya (framework, hosting, database, login, email, penyimpanan file), lalu nilai 5 layanan di bawah.

Buat tabel: layanan | yang dipakai web sekarang | cocok / tidak perlu / bentrok | alasan | tingkat kesulitan pasang.

Aturan:
- Jangan mengubah kode sebelum pemilik proyek menyetujui.
- Jangan mengganti layanan yang sudah berjalan baik (misalnya database atau login yang sudah ada) kecuali ada masalah nyata.
- "Tidak perlu" adalah jawaban yang sah.
- Jangan ubah tampilan.
- Kalau disetujui, pasang satu layanan per langkah, lalu tes.
- Jangan membuka atau menampilkan isi rahasia di `.env`.
- Beri tahu dulu kalau butuh biaya, kartu, atau domain.
- Jawab dalam Bahasa Indonesia.

## 1. Cloudflare Pages / Workers (hosting)
- Kata video: push ke GitHub langsung online, bandwidth tidak dibatasi.
- Cek: request file statis gratis tanpa batas, 500 build/bulan.
- Kode server dibatasi 100.000 request/hari dan CPU 10 ms per request.
- Situs statis: Pages masih bisa dipakai.
- Aplikasi Next.js dengan server: pakai Cloudflare **Workers** (vinext, atau adapter `@opennextjs/cloudflare`). Jangan pakai `@cloudflare/next-on-pages`.

## 2. Neon (database Postgres)
- Gratis: 1 GB per project, 100 CU-hours per project per bulan.
- Tidur setelah 5 menit tidak dipakai, jadi request pertama bisa agak lambat.
- Di serverless, pakai driver `@neondatabase/serverless`.
- Env: `DATABASE_URL` (hanya di server).

## 3. Clerk (login)
- Login Google, GitHub, email. Package Next.js: `@clerk/nextjs`.
- Gratis sampai 50.000 retained users per bulan per aplikasi (pengguna yang kembali setelah hari pertama).
- PENTING: mode production butuh domain sendiri. Subdomain gratis (`*.pages.dev`, `*.workers.dev`) hanya bisa memakai key development.
- Env: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`.
- Cek hak akses di server, jangan hanya menyembunyikan tombol.

## 4. Resend (kirim email)
- Untuk email selamat datang, reset password, notifikasi. Package: `resend`.
- Gratis 3.000 email/bulan, **maksimal 100 per hari**.
- Tanpa domain terverifikasi, hanya bisa kirim tes ke email akun sendiri.
- Env: `RESEND_API_KEY` (hanya di server).
- Catatan: reset password untuk akun Clerk sudah diurus Clerk.

## 5. Cloudflare R2 (penyimpanan file)
- Untuk foto profil dan upload pengguna. Kompatibel dengan S3.
- Gratis 10 GB-bulan, 1 juta operasi tulis/list, 10 juta operasi baca per bulan. Unduhan (egress) gratis.
- Bisa diminta metode pembayaran saat mengaktifkan; lewat limit akan ditagih.
- Batasi ukuran dan tipe file di server. Simpan hanya key/URL file di database, bukan isi file.
