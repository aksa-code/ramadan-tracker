import type { Metadata } from "next";
import HalamanLegal from "@/components/halaman-legal";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description:
    "Data yang disimpan Jejak Ramadan, alasan penyimpanannya, dan cara menghubungi pengelola.",
};

export default function KebijakanPrivasiPage() {
  return (
    <HalamanLegal
      judul="Kebijakan Privasi"
      diperbarui="Terakhir diperbarui: 2 Januari 2027"
    >
      <section>
        <h2>Pengelola</h2>
        <p>
          Jejak Ramadan dikelola oleh pengelola perorangan, bukan perusahaan.
          Pengelola bertindak sebagai pengendali data pribadi untuk layanan
          ini. Pertanyaan dan permintaan terkait data pribadi dapat dikirim ke
          kontak yang tercantum di bagian bawah halaman.
        </p>
      </section>

      <section>
        <h2>Data yang disimpan</h2>
        <p>Saya menyimpan data berikut agar aplikasi dapat berjalan:</p>
        <ul>
          <li>
            Email akun dan jenis kelamin (laki-laki atau perempuan) yang dipilih
            saat mendaftar.
          </li>
          <li>
            Kata sandi. Kata sandi tidak disimpan sebagai teks biasa dan
            pengelolaannya dilakukan oleh Supabase Auth.
          </li>
          <li>
            Catatan ibadah: sholat, puasa, tilawah, catatan harian, kondisi
            haid atau sakit, kebiasaan tambahan, target khatam, dan halaman
            Quran yang ditandai.
          </li>
          <li>
            Data pembelian dan klaim: email saat checkout, kode pesanan, ID
            pesan Lynk, nominal, produk, dan status akses Premium.
          </li>
          <li>
            Masukan: jenis, isi pesan, nilai, izin publikasi, dan nama tampilan
            bila izin publikasi diberikan.
          </li>
          <li>
            Log keamanan: email, ID pengguna, alamat IP, user-agent, jenis
            aktivitas (login, logout, klaim, webhook, admin), status berhasil
            atau gagal, dan detail singkat.
          </li>
          <li>
            Cookie sesi untuk login dan cookie sesi admin untuk panel admin.
          </li>
        </ul>
      </section>

      <section>
        <h2>Cara data dipakai</h2>
        <ul>
          <li>Menyediakan fitur pencatatan, rekap, dan laporan PDF.</li>
          <li>Memverifikasi pembelian dan membuka akses Premium.</li>
          <li>
            Mengirim tautan atur ulang kata sandi bila fitur lupa kata sandi
            dipakai.
          </li>
          <li>Menjaga keamanan, mencegah penyalahgunaan, dan memeriksa gangguan.</li>
          <li>Membaca masukan untuk memperbaiki layanan.</li>
        </ul>
      </section>

      <section>
        <h2>Pihak pendukung</h2>
        <p>
          Supabase dipakai untuk database dan autentikasi. Penyedia hosting
          menjalankan aplikasi. Lynk.id menangani pembayaran. Penyedia layanan
          email dipakai hanya untuk mengirim tautan atur ulang kata sandi bila
          fitur itu diaktifkan. Saya tidak menjual data pribadi kepada pihak
          lain.
        </p>
      </section>

      <section>
        <h2>Penyimpanan dan keamanan</h2>
        <p>
          Data disimpan di Supabase dan aplikasi memakai aturan akses per
          pengguna agar catatan satu akun tidak terbaca akun lain. Akses
          tingkat penuh di server dibatasi untuk operasi aplikasi seperti
          webhook dan panel admin. Saya tidak dapat menjamin layanan bebas dari
          gangguan atau akses tanpa izin.
        </p>
      </section>

      <section>
        <h2>Lama penyimpanan</h2>
        <p>
          Data akun dan catatan ibadah disimpan selama akun aktif. Setelah
          permintaan penghapusan akun disetujui, saya menghapus data yang dapat
          dihapus, kecuali data yang perlu disimpan untuk kewajiban hukum.
          Log keamanan disimpan selama diperlukan untuk pemeriksaan keamanan.
        </p>
      </section>

      <section>
        <h2>Hak pengguna</h2>
        <p>
          Kamu dapat meminta akses, perbaikan, penghapusan akun atau data, dan
          menarik izin publikasi testimoni. Kirim permintaan melalui kontak di
          bawah halaman. Saya dapat meminta verifikasi identitas sebelum
          memproses permintaan tertentu.
        </p>
      </section>

      <section>
        <h2>Anak di bawah 18 tahun</h2>
        <p>
          Layanan ini ditujukan untuk pengguna berusia 18 tahun ke atas dan
          tidak dirancang untuk anak di bawah 18 tahun.
        </p>
      </section>

      <section>
        <h2>Perubahan kebijakan</h2>
        <p>
          Saya dapat memperbarui kebijakan ini. Perubahan yang berlaku akan
          ditandai dengan tanggal pembaruan di bagian atas halaman ini.
        </p>
      </section>
    </HalamanLegal>
  );
}
