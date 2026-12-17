# Design: Tracker Ramadan

Rancangan visual yang disetujui. Dokumen ini menggantikan versi sebelumnya. Jangan membuat gaya baru; ikuti nilai di bawah persis.

## Arah

Tenang ala malam Ramadan. Header hijau tua dengan sudut bawah membulat, konten di kartu putih membulat di atas latar abu muda. Kuning amber hanya untuk penanda (beruntun, hari ini, titik timeline). Mobile-first, lebar acuan 390px. **Mode terang saja untuk MVP** (mode gelap di luar cakupan).

## Token warna

| Token | Nilai | Dipakai untuk |
|---|---|---|
| `primary-dark` | `#064E32` | header, kartu Premium, tombol utama |
| `primary` | `#0F7F44` | centang, bar progres, kubah busur, sel "penuh" |
| `arc-track` | `#0A6B45` | trek busur progres |
| `amber` | `#F5B921` | progres busur, chip beruntun, hari ini, titik timeline |
| `amber-soft` | `#FBE3A0` | halo titik timeline selesai |
| `bg` | `#F1F3F0` | latar halaman |
| `card` | `#FFFFFF` | kartu |
| `ink` | `#14211F` | teks utama |
| `muted` | `#55625E` | teks redup |
| `muted-on-dark` | `#CDE5D8` | teks redup di atas hijau |
| `line` | `#E3E9E6` | garis, trek bar |
| `dash` | `#B8C4BF` | garis putus timeline, sel mendatang |
| `control` | `#8A9892` | tepi input dan lingkaran centang kosong |
| `partial` | `#BFE6CF` | sel "sebagian" (teks `#0B3B24`) |
| `missed` | `#E6EAE7` | sel "terlewat" |

Kontras (perkiraan, verifikasi ulang saat build): putih di atas `primary` sekitar 5:1; putih di atas `primary-dark` sekitar 10:1; `muted` di atas `bg` sekitar 5,7:1; `ink` di atas `amber` sekitar 9:1.

```css
/* app/globals.css */
@import "tailwindcss";

@theme {
  --color-primary-dark: #064E32;
  --color-primary: #0F7F44;
  --color-arc-track: #0A6B45;
  --color-amber: #F5B921;
  --color-amber-soft: #FBE3A0;
  --color-bg: #F1F3F0;
  --color-card: #FFFFFF;
  --color-ink: #14211F;
  --color-muted: #55625E;
  --color-muted-on-dark: #CDE5D8;
  --color-line: #E3E9E6;
  --color-dash: #B8C4BF;
  --color-control: #8A9892;
  --color-partial: #BFE6CF;
  --color-missed: #E6EAE7;
  --font-sans: var(--font-jakarta), system-ui, sans-serif;
  --shadow-card: 0 2px 8px rgba(6, 78, 50, 0.08);
  --shadow-row: 0 1px 4px rgba(6, 78, 50, 0.08);
  --radius-card: 20px;
  --radius-row: 16px;
}

body { background: var(--color-bg); color: var(--color-ink); }
```

## Tipografi

Plus Jakarta Sans (400, 500, 600, 700, 800) lewat `next/font/google`, variabel `--font-jakarta`. Judul bobot 800 dengan letter-spacing `-0.02em`. Ukuran: judul layar 30-34px, angka besar 26-34px, isi 15-16px, keterangan 12-13px.

## Bentuk

Sudut bawah header 32px; kartu 20px; baris sholat dan input 16px; sel kalender 12px; tombol utama pil (tinggi 52px, radius 26px); chip 999px; navigasi bawah sudut atas 24px. Bayangan kartu `shadow-card`, baris `shadow-row`, navigasi `0 -2px 10px rgba(6,78,50,.08)`.

## Komponen

- **Header hijau:** latar `primary-dark`, teks putih. Di layar Hari ini berisi sapaan, "Hari ke-N Ramadan", chip beruntun (amber, teks `ink`), dan busur progres.
- **Busur progres:** SVG setengah lingkaran. Trek `arc-track`, progres `amber` (ujung membulat), kubah `primary` berisi "4/7" dan "ibadah selesai". Di bawahnya dua ringkasan (Sholat, Tilawah).
- **Kartu Puasa:** judul, bar progres "12/30" (`primary` di atas `line`), tombol centang bulat di kanan.
- **Timeline sholat:** titik amber 12px di kiri tersambung garis putus-putus `dash`; titik selesai diberi halo `amber-soft`. Tiap baris adalah satu `<button aria-pressed>` berisi kotak ikon 34px, nama, status ("Sudah dicatat" / "Belum dicatat"), dan lingkaran centang 28px (kosong: tepi `control`; terisi: `primary` dengan tanda centang putih).
- **Stepper tilawah:** tombol − dan + berukuran 44px, tepi dan tanda `primary`, angka di tengah.
- **Navigasi bawah:** 3 tab (Hari ini, Rekap, Akses); tab aktif bertinta `primary-dark`, bobot 800, titik amber di atasnya.
- **Kalender 30 hari:** grid 6 kolom. Penuh `primary` (teks putih), sebagian `partial`, terlewat `missed`, hari ini `amber`, mendatang garis putus `dash`. Legenda tiga warna di atasnya.
- **Kartu Premium:** latar `primary-dark`, teks putih, tombol amber "Buka Premium" (tinggi 48px).
- **Layar Masuk:** header hijau berisi logo (bulan sabit amber di kotak `primary`) dan judul; kartu form menumpuk di bawah header (margin atas -40px); kartu "Gratis untuk mulai" di bawah.

## Layout

Satu kolom, lebar acuan 390px, padding sisi 20px, jarak antar kartu 10-16px. Navigasi bawah menempel di dasar. Halaman boleh digulir bila konten lebih panjang dari layar.

## Aksesibilitas

- Target sentuh minimal 44px (tombol 52px, baris sholat 50px, stepper 44px).
- Kontras teks minimal 4,5:1 (lihat catatan di bagian warna).
- Status tidak hanya dibedakan lewat warna: kalender berbeda terang-gelap, centang berbeda bentuk (kosong vs terisi dengan tanda).
- Gunakan elemen asli: `<button>`, `<a>`, `<input>` dengan `<label>`. Tombol ikon diberi `aria-label`. Baris sholat memakai `aria-pressed`.

## Keadaan dan microcopy

- Masuk: "Catat ibadahmu, hari demi hari." / "Kirim tautan masuk" / "Kami kirim tautan masuk ke emailmu. Tanpa kata sandi." / berhasil: "Tautan masuk sudah dikirim ke {email}. Buka email itu, lalu klik tautannya." / gagal: "Tautan gagal dikirim. Periksa alamat email, lalu coba lagi."
- Hari ini: "Hari ke-{n} Ramadan" / "{x} dari 7 ibadah selesai" / "Sudah dicatat" / "Belum dicatat".
- Rekap kosong (belum ada catatan): "Belum ada catatan. Mulai dari halaman Hari ini."
- Gratis vs premium: "Gratis untuk mulai" / "Statistik lengkap dan ekspor data" / "Buka Premium".
- Klaim Akses: "Masukkan kode pesanan dari Lynk" / berhasil: "Akses Premium aktif." / gagal: "Kode tidak ditemukan atau sudah dipakai."
- Error umum: "Terjadi kesalahan. Coba lagi sebentar."
