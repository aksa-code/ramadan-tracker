# PRD: Tracker Ibadah Ramadan

Status: draf MVP. Tanggal: 11 Desember 2026. Target rilis: sebelum 1 Februari 2027.

## 1. Tujuan dan masalah

Ramadan 2027 diperkirakan mulai 8 Februari 2027. Banyak Muslim Indonesia mencatat ibadah di buku, aplikasi catatan, atau spreadsheet, sehingga catatan tercecer, konsistensi sulit dilihat, dan input terasa panjang.

Produk ini adalah web app mobile-first untuk mencatat sholat 5 waktu, puasa, tilawah, dan catatan harian dalam kurang dari satu menit, lalu melihat rekap 30 hari dan streak tanpa gamifikasi berlebihan. Dijual lewat Lynk.id dengan fitur dasar gratis dan fitur lanjutan berbayar. Bukan pengganti aplikasi Al-Quran, jadwal sholat, atau pembinaan agama.

## 2. Pengguna sasaran

- Muslim Indonesia usia 18 sampai 45 tahun, membuka dari HP Android atau iOS.
- Ingin konsisten beribadah tetapi tidak menyukai aplikasi ramai, kompetitif, atau menghakimi.
- Pembeli: pengguna yang menghargai rekap, statistik, dan ekspor data, lalu membayar lewat Lynk.id.

## 3. Cerita pengguna utama

1. Sebagai pengguna baru, saya ingin masuk lewat tautan email agar tidak perlu mengingat kata sandi.
2. Sebagai pengguna harian, saya ingin mencatat sholat, puasa, tilawah, dan catatan dari HP dalam kurang dari satu menit.
3. Sebagai pengguna, saya ingin melihat rekap dan streak agar tahu konsistensi saya tanpa merasa dihakimi.
4. Sebagai pembeli, saya ingin akses premium aktif otomatis atau lewat kode pesanan agar tidak perlu menghubungi admin.
5. Sebagai pengguna premium, saya ingin mengekspor data agar catatan saya tidak terkunci di aplikasi.

## 4. Kondisi teknis saat ini

Hasil pemeriksaan repo pada 11 Desember 2026: proyek masih scaffold `create-next-app` (Next.js 16, App Router, TypeScript, Tailwind, tanpa `src`). Baru ada `app/layout.tsx`, `app/page.tsx`, dan `app/globals.css`. `lib/supabase`, `proxy.ts`, `auth/callback`, `/hari-ini`, dan skema database belum ada. Semua item itu masuk pekerjaan MVP, bukan asumsi yang sudah selesai.

## 5. Fitur MVP dan kriteria selesai

### F1. Login magic link

Pengguna memasukkan email, menerima tautan, lalu masuk ke `/hari-ini`.

Selesai jika:
- Email tidak valid menampilkan pesan di form dan tidak mengirim permintaan.
- Email valid menampilkan konfirmasi kirim.
- Tautan membuat sesi dan mengarah ke `/hari-ini`.
- Tautan kedaluwarsa atau sudah dipakai menampilkan pesan dan cara minta tautan baru.
- Halaman aplikasi menolak pengguna tanpa sesi.
- Logout menghapus sesi.
- Email yang dipakai untuk mencocokkan premium harus email terverifikasi.

### F2. Halaman Hari ini

Satu layar untuk tanggal hari ini: 5 sholat, puasa, jumlah halaman tilawah, dan catatan.

Selesai jika:
- Ada satu kontrol per sholat: Subuh, Dzuhur, Ashar, Maghrib, Isya. Bisa dicentang dan dibatalkan.
- Ada kontrol puasa yang bisa dicentang dan dibatalkan.
- Tilawah menerima bilangan bulat 0 atau lebih dan menolak input bukan angka.
- Catatan tersimpan.
- Setiap perubahan tersimpan otomatis dengan status jelas: menyimpan, tersimpan, gagal.
- Data bertahan setelah halaman dimuat ulang.
- Pengguna hanya bisa membaca dan mengubah catatan miliknya.
- MVP hanya mengubah catatan hari ini. Hari lampau bersifat baca saja.

### F3. Rekap 30 hari dan streak

Halaman rekap menampilkan 30 hari Ramadan, total ibadah, dan streak.

Selesai jika:
- Menampilkan status per hari, total hari tercatat, total sholat, total puasa, dan total halaman.
- Streak dihitung sesuai definisi yang disepakati (lihat Pertanyaan terbuka).
- Data pengguna lain tidak pernah tampil.
- Keadaan kosong tampil sebelum ada catatan.
- Tidak ada teks yang mempermalukan pengguna karena streak putus.

### F4. Klaim akses

Halaman `/klaim` untuk pengguna yang sudah login dan punya kode pesanan Lynk.id.

Selesai jika:
- Pengguna memasukkan kode pesanan (`refId`) dan email yang dipakai saat checkout di Lynk. Klaim cocok jika `refId` ada, belum dipakai, dan email pembelian cocok (dibandingkan setelah trim/lowercase).
- Kode yang sama tidak bisa dipakai dua kali.
- Kode/email tidak cocok atau kode sudah dipakai memberi satu pesan umum yang sama (tidak membocorkan penyebab).
- Percobaan gagal dibatasi per pengguna di server (>= 5 gagal dalam 15 menit → ditolak sementara). Batas dihitung di database, bukan memori proses.
- Setelah klaim berhasil, fitur premium terbuka tanpa perlu login ulang.

### F5. Webhook Lynk

Endpoint `POST /api/lynk-webhook` menerima pembayaran dari Lynk.id.

Selesai jika:
- Signature diverifikasi dengan SHA-256 dari gabungan `amount`, `refId`, `message_id`, dan merchant key, lalu dibandingkan dengan header `X-Lynk-Signature` memakai perbandingan waktu konstan.
- Signature salah menghasilkan 401 dan tidak menulis data. Metode selain POST dijawab 405.
- `message_id` yang sama tidak menggandakan pesanan atau akses.
- Event yang tidak dikenal dijawab 200 dan diabaikan.
- Email pembelian yang sama dengan email pengguna terverifikasi mengaktifkan premium otomatis.
- Jika pengguna belum ada, pesanan disimpan sebagai pending dan aktif saat pengguna pertama kali masuk dengan email yang sama.
- Jika email tidak cocok, `refId` menjadi kode klaim sekali pakai.
- Merchant key hanya ada di server.

### F6. Pembeda gratis dan premium

Selesai jika:
- Pengguna gratis tidak bisa membuka target khatam, kebiasaan tambahan, statistik rinci, atau ekspor lewat UI maupun akses langsung ke route/API. Pemeriksaan dilakukan di server dan di database (policy/RLS), bukan hanya menyembunyikan tombol.
- Pengguna premium bisa membuka fitur tersebut.
- Tombol upgrade menuju halaman Lynk.id yang nyata.
- Halaman Akun menampilkan email, status premium, tautan klaim, dan logout. Status premium berubah setelah klaim atau pembayaran tanpa login ulang.
- MVP memakai mode terang saja. Tema/gelap di luar cakupan.

## 6. Gratis vs premium

| Fitur | Gratis | Premium |
|---|---|---|
| Catat sholat, puasa, tilawah, catatan | Ya | Ya |
| Rekap 30 hari dan streak | Ringkas | Rinci |
| Target khatam (target tanggal/halaman, sisa, halaman per hari) | Tidak | Ya |
| Kebiasaan tambahan (pilih dari daftar tetap) | Tidak | Ya |
| Statistik rinci (konsistensi per sholat, tren, hari terbaik) | Tidak | Ya |
| Ekspor data (CSV) | Tidak | Ya |
| Klaim akses | Ya | Ya |

Mode terang saja untuk MVP. Tema tambahan/gelap di luar cakupan.

## 7. Alur pembelian dan aktivasi premium

1. Pengguna membuka halaman premium dan diarahkan ke Lynk.id.
2. Setelah bayar, Lynk.id mengirim webhook ke `/api/lynk-webhook`.
3. Server memverifikasi signature, menolak jika tidak cocok, lalu menyimpan pesanan berdasarkan `message_id` dan `refId`.
4. Server mencocokkan email pembelian dengan email pengguna terverifikasi.
5. Jika cocok, premium aktif otomatis. Jika belum ada akun, pesanan menunggu dan aktif saat akun dengan email itu dibuat.
6. Jika tidak cocok, pengguna login lalu membuka `/klaim` dan memasukkan `refId`. Kode dipakai sekali.
7. Kiriman ulang atau replay tidak mengubah apa pun.
8. Refund dan chargeback belum ditangani di MVP (lihat Pertanyaan terbuka).

## 8. Keamanan dan privasi

- Autentikasi hanya lewat magic link Supabase. HTTPS dan cookie aman lewat `@supabase/ssr`.
- RLS aktif di semua tabel; setiap baris terikat ke `auth.uid()`. Service role hanya di server.
- Webhook memakai secret server, signature, perbandingan waktu konstan, idempotensi, dan penolakan 401.
- Klaim dibatasi lajunya dan memakai pesan error umum untuk mencegah enumerasi kode.
- Simpan data minimal: email, catatan ibadah, dan metadata pesanan. Data kartu tidak pernah masuk. Log tidak memuat email, kode pesanan, atau isi catatan.
- Kepatuhan UU PDP: kebijakan privasi dan syarat layanan tersedia sebelum penjualan, ada persetujuan saat pendaftaran, dan ada prosedur permintaan hapus data.
- Ekspor hanya untuk data milik sendiri dan diperiksa di server.
- Tidak ada dashboard admin di MVP. Akses database langsung dibatasi ke operator.

## 9. Di luar cakupan

- Login Google, multi-bahasa, aplikasi native, dan mode offline.
- Notifikasi push, fitur sosial, jadwal sholat otomatis, dan pengingat waktu sholat.
- Mengedit catatan hari lampau, restore atau impor backup, dan akun keluarga.
- Dashboard admin, blog, referral, dan program afiliasi.

## 10. Metrik keberhasilan

Angka di bawah adalah target, bukan janji.

- 30 sampai 50 penjualan pre-sale sebelum 1 Februari 2027.
- Minimal 70 persen pembeli membuka tautan dan mencatat minimal satu hari dalam 7 hari pertama.
- Minimal 50 persen pengguna aktif mencatat minimal 20 dari 30 hari Ramadan.
- Minimal 99 persen webhook valid dan 90 persen klaim valid berhasil.
- Kurang dari 1 persen sesi error tak tertangani dan tidak ada insiden P0.
- Lima uji pengguna sebelum rilis berhasil menyelesaikan pencatatan pertama dalam kurang dari satu menit.

## 11. Pertanyaan terbuka

1. Berapa harga pre-sale dan harga normal? Apakah satu kali bayar, langganan, atau per Ramadan?
2. Apa definisi streak? Cukup satu ibadah per hari, semua sholat, atau hari lengkap?
3. Apa satuan tilawah: halaman, juz, atau ayat? Berapa target harian?
4. Zona waktu mana yang menentukan batas hari? Ikut perangkat, Asia/Jakarta, atau pilihan pengguna?
5. Apakah rekap 30 hari tetap gratis atau sebagian dipindah ke premium?
6. Berapa lama akses premium berlaku?
7. Bagaimana kebijakan refund dan event refund dari Lynk.id?
8. Apakah backup harus mencakup restore di MVP, atau ekspor satu arah cukup?
9. Apa format persis signature Lynk: encoding, urutan, pemisah, dan format `amount`?
10. Apa nama produk final, domain, dan kontak dukungan?
11. Apakah pembeli dengan email berbeda perlu verifikasi tambahan saat klaim?
12. Tanggal pasti awal Ramadan 2027 dan durasi 29 atau 30 hari?

