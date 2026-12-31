import Link from "next/link";
import { bandingkanHari, type RekapMingguan } from "@/lib/rekap";
import { labelTanggal } from "@/lib/tanggal";

type Props = {
  data: RekapMingguan;
};

const KARTU = "rounded-card bg-card p-5 shadow-card";
const HARI_PEKAN = 7;

export default function Mingguan({ data }: Props) {
  const { tilawah, hariTerbaik } = data;
  const hariIni = data.hari[HARI_PEKAN - 1];
  const kemarin = data.hari[HARI_PEKAN - 2];
  const arah = bandingkanHari(hariIni, kemarin);
  const selisihSholat = hariIni.sholat - kemarin.sholat;
  const selisihTilawah = hariIni.tilawah - kemarin.tilawah;
  const hariIniKosong = hariIni.status === "kosong";
  const kemarinKosong = kemarin.status === "kosong";

  let judulMotivasi: string;
  let isiMotivasi: string;

  if (hariIni.status === "haid") {
    judulMotivasi = "Hari ini haid";
    isiMotivasi = "Sholat, puasa, dan tarawih tidak wajib. Streak tetap berjalan.";
  } else if (hariIni.status === "sakit") {
    judulMotivasi = "Hari ini sakit";
    isiMotivasi = "Catat ibadah yang masih mampu dilakukan.";
  } else if (kemarin.status === "sakit" && hariIniKosong) {
    judulMotivasi = "Kemarin sakit, hari ini belum tercatat";
    isiMotivasi = "Kalau sudah mampu, mulai satu ibadah dulu.";
  } else if (hariIniKosong && kemarinKosong) {
    judulMotivasi = "Belum ada catatan hari ini";
    isiMotivasi = "Dua hari terakhir masih kosong. Mulai satu ibadah dulu sudah cukup.";
  } else if (kemarinKosong) {
    judulMotivasi = "Kemarin kosong, hari ini terisi";
    isiMotivasi = "Langkah pertamamu sudah tercatat. Lanjutkan besok.";
  } else if (hariIniKosong) {
    judulMotivasi = "Hari ini belum tercatat";
    isiMotivasi = "Kemarin sudah ada catatan. Isi satu ibadah dulu supaya tidak ketinggalan.";
  } else if (arah === "naik") {
    const rincian = [
      selisihSholat > 0 ? `+${selisihSholat} sholat` : null,
      selisihTilawah > 0 ? `+${selisihTilawah} halaman` : null,
    ]
      .filter(Boolean)
      .join(", ");
    judulMotivasi = "Lebih baik dari kemarin";
    isiMotivasi = `${rincian}. Pertahankan ritmenya besok.`;
  } else if (arah === "turun") {
    const rincian = [
      selisihSholat < 0 ? `${selisihSholat} sholat` : null,
      selisihTilawah < 0 ? `${selisihTilawah} halaman` : null,
    ]
      .filter(Boolean)
      .join(", ");
    judulMotivasi = "Belum melebihi kemarin";
    isiMotivasi = `${rincian}. Masih ada waktu hari ini untuk mengejar satu ibadah lagi.`;
  } else {
    judulMotivasi = "Masih sama seperti kemarin";
    isiMotivasi = "Tidak turun, tapi belum naik. Tambah satu ibadah lagi hari ini.";
  }

  return (
    <>
      <section className={KARTU}>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[16px] font-extrabold">Sholat 7 hari terakhir</h2>
          <p className="text-[12px] font-semibold tabular-nums text-muted">
            {data.totalSholat}/{data.totalSholatMaksimal} sholat
          </p>
        </div>
        <ul
          className="mt-4 grid grid-cols-7 items-end gap-2"
          aria-label="Grafik batang sholat 7 hari terakhir"
        >
          {data.hari.map((item) => {
            const label = labelTanggal(item.tanggal);
            const tinggi = Math.round((item.sholat / 5) * 100);
            return (
              <li key={item.tanggal} className="flex min-w-0 flex-col items-center gap-2">
                <span
                  aria-hidden="true"
                  className="text-[11px] font-semibold tabular-nums text-muted"
                >
                  {item.sholat}
                </span>
                <div
                  role="img"
                  aria-label={`${label.hari}, ${label.angka} ${label.bulan}: ${item.sholat} dari 5 sholat`}
                  className="flex h-24 w-full items-end rounded-xl bg-bg"
                >
                  <div
                    className="w-full rounded-xl bg-primary"
                    style={{ height: `${tinggi}%` }}
                  />
                </div>
                <span
                  aria-hidden="true"
                  className="text-[11px] font-semibold text-muted"
                >
                  {label.hari.slice(0, 3)}
                </span>
              </li>
            );
          })}
        </ul>
        {data.hariAktif < 7 && (
          <p className="mt-3 text-[12px] text-muted">
            {data.hariAktif === 0
              ? "Belum ada catatan pekan ini. Mulai dari halaman Hari ini."
              : "Catatan pekan ini masih sedikit. Statistik akan makin berguna setelah beberapa hari."}
          </p>
        )}
      </section>

      <section className={KARTU}>
        <h2 className="text-[16px] font-extrabold">Konsistensi per sholat</h2>
        <ul className="mt-4 space-y-3">
          {data.konsistensi.map((item) => (
            <li key={item.kunci} className="text-[13px]">
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold text-ink">{item.nama}</span>
                <span className="font-semibold tabular-nums text-muted">
                  {item.persen}%
                </span>
              </div>
              <div
                role="img"
                aria-label={`${item.nama}: ${item.persen}%`}
                className="mt-1.5 h-2 overflow-hidden rounded-full bg-line"
              >
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${item.persen}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[13px] text-muted">{data.wawasan}</p>
      </section>

      <section className={KARTU}>
        <h2 className="text-[16px] font-extrabold">Tilawah</h2>
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-5">
          <div>
            <dt className="text-[12px] text-muted">Total</dt>
            <dd className="mt-1 text-[22px] font-extrabold leading-none tabular-nums">
              {tilawah.total}
              <span className="text-[13px] font-semibold text-muted">
                {" "}
                halaman
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-[12px] text-muted">Rata-rata per hari</dt>
            <dd className="mt-1 text-[22px] font-extrabold leading-none tabular-nums">
              {tilawah.rataRata}
              <span className="text-[13px] font-semibold text-muted">
                {" "}
                halaman
              </span>
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="text-[12px] text-muted">
              Selisih dengan 7 hari sebelumnya
            </dt>
            <dd className="mt-1 text-[22px] font-extrabold leading-none tabular-nums">
              {tilawah.selisih > 0 ? "+" : ""}
              {tilawah.selisih}
              <span className="text-[13px] font-semibold text-muted">
                {" "}
                halaman
              </span>
            </dd>
          </div>
        </dl>
      </section>

      <section className="rounded-card bg-amber p-5 text-ink shadow-card">
        <p className="text-[12px] font-semibold">Perkembangan hari ini</p>
        <h2 className="mt-1 text-[18px] font-extrabold leading-snug">
          {judulMotivasi}
        </h2>
        <p className="mt-1.5 text-[13px] leading-relaxed">{isiMotivasi}</p>
        {hariIniKosong && kemarinKosong && (
          <Link
            href="/hari-ini"
            className="tekan mt-3 inline-flex min-h-11 items-center text-[13px] font-bold underline decoration-ink/40 underline-offset-4"
          >
            Mulai di halaman Hari ini
          </Link>
        )}
      </section>

      <section className={KARTU}>
        <h2 className="text-[16px] font-extrabold">Hari terbaik</h2>
        {hariTerbaik ? (
          <p className="mt-2 text-[15px] font-semibold text-ink">
            {(() => {
              const label = labelTanggal(hariTerbaik.tanggal);
              return `${label.hari}, ${label.angka} ${label.bulan}`;
            })()}
            <span className="mt-1 block text-[13px] font-normal text-muted">
              {hariTerbaik.sholat} sholat, {hariTerbaik.tilawah} halaman
            </span>
          </p>
        ) : (
          <p className="mt-2 text-[13px] text-muted">
            Belum ada catatan pekan ini.
          </p>
        )}
      </section>
    </>
  );
}
