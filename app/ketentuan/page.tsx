import type { Metadata } from "next";
import HalamanLegal from "@/components/halaman-legal";

export const metadata: Metadata = {
  title: "Ketentuan Layanan",
  description:
    "Aturan pemakaian Jejak Ramadan, akun, akses Premium, dan batas tanggung jawab pengelola.",
};

export default function KetentuanLayananPage() {
  return (
    <HalamanLegal
      judul="Ketentuan Layanan"
      diperbarui="Terakhir diperbarui: 2 Januari 2027"
    >
      <section>
        <h2>Layanan</h2>
        <p>
          Jejak Ramadan adalah aplikasi web untuk mencatat ibadah harian dan
          melihat rekapnya. Jejak Ramadan dikelola oleh pengelola perorangan,
          bukan perusahaan. Dengan memakai layanan ini, kamu menerima ketentuan
          di halaman ini.
        </p>
      </section>

      <section>
        <h2>Akun</h2>
        <p>
          Isi data akun dengan benar dan jaga kerahasiaan kata sandi. Hubungi
          pengelola lewat kontak di bawah halaman bila kamu mencurigai akses
          tanpa izin ke akunmu.
        </p>
      </section>

      <section>
        <h2>Fitur gratis dan Premium</h2>
        <p>
          Fitur dasar dapat dipakai tanpa biaya. Fitur lanjutan terbuka setelah
          akses Premium aktif. Kode pesanan hanya dapat diklaim satu kali dan
          harus cocok dengan email checkout. Saya dapat menambah, mengubah,
          atau menghentikan fitur dengan pembaruan di aplikasi atau halaman
          ini.
        </p>
      </section>

      <section>
        <h2>Pembayaran</h2>
        <p>
          Pembayaran dilakukan melalui Lynk.id. Ketentuan pembayaran dan
          pengembalian dana mengikuti ketentuan Lynk.id. Bila kode pesanan
          gagal diklaim, hubungi pengelola dengan menyertakan email checkout
          dan kode pesanan.
        </p>
      </section>

      <section>
        <h2>Penggunaan yang dilarang</h2>
        <ul>
          <li>Mengirim data palsu, spam, atau permintaan dalam jumlah berlebihan.</li>
          <li>Mencoba mengakses akun, data, atau panel admin tanpa izin.</li>
          <li>Mengganggu atau membebani layanan secara sengaja.</li>
          <li>Memakai layanan untuk kegiatan yang melanggar hukum.</li>
        </ul>
      </section>

      <section>
        <h2>Catatan dan masukan</h2>
        <p>
          Catatan ibadah yang kamu buat tetap menjadi milikmu. Masukan dan
          testimoni dapat dipakai untuk memperbaiki layanan. Testimoni hanya
          ditampilkan dengan izin publikasi dari pengguna.
        </p>
      </section>

      <section>
        <h2>Ketersediaan layanan</h2>
        <p>
          Layanan disediakan apa adanya. Saya berusaha menjaga layanan tetap
          berjalan, tetapi tidak menjamin layanan bebas gangguan dan tidak
          menjamin data selalu dapat dipulihkan. Simpan salinan laporan PDF
          untuk catatan penting.
        </p>
      </section>

      <section>
        <h2>Batas tanggung jawab</h2>
        <p>
          Sejauh diizinkan hukum yang berlaku, saya tidak bertanggung jawab
          atas kerugian tidak langsung yang timbul dari pemakaian layanan.
          Ketentuan ini tidak menghapus hak pengguna yang dilindungi undang
          undang.
        </p>
      </section>

      <section>
        <h2>Hukum yang berlaku</h2>
        <p>
          Ketentuan ini mengikuti hukum Republik Indonesia. Bila ada
          perselisihan, kita selesaikan lewat musyawarah lebih dulu.
        </p>
      </section>

      <section>
        <h2>Perubahan ketentuan</h2>
        <p>
          Saya dapat memperbarui ketentuan ini. Perubahan yang berlaku akan
          ditandai dengan tanggal pembaruan di bagian atas halaman ini.
        </p>
      </section>
    </HalamanLegal>
  );
}
