import Link from "next/link";
import KeteranganPremium from "@/components/keterangan-premium";
import { adaAktivitas, jumlahSholat } from "@/lib/ibadah";
import {
  type LogRekap,
  type StatusHari,
  statusHari as statusRekap,
} from "@/lib/rekap";
import { labelTanggal } from "@/lib/tanggal";

type StatusKalender =
  | StatusHari
  | "terlewat"
  | "mendatang"
  | "hari-ini";

type Khatam = {
  target: string;
  total: number;
  terkumpul: number;
  sisa: number;
  perHari: number;
} | null;

type Props = {
  daftarTanggal: string[];
  logs: LogRekap[];
  hariIni: string;
  premium: boolean;
  khatam: Khatam;
  kebiasaanRingkas: { nama: string; jumlah: number }[];
  lynkUrl: string;
};

const KARTU = "rounded-card bg-card p-5 shadow-card";

const KELAS_SEL: Record<StatusKalender, string> = {
  penuh: "bg-primary text-white",
  sebagian: "bg-partial text-[#0b3b24]",
  haid: "bg-line text-ink",
  sakit: "bg-missed text-ink",
  kosong: "bg-bg text-muted border border-line",
  terlewat: "bg-bg text-muted border border-line",
  mendatang: "border border-dashed border-dash text-muted",
  "hari-ini":
    "bg-amber text-ink font-extrabold outline outline-2 outline-offset-2 outline-primary-dark",
};

const KETERANGAN_SEL: Record<StatusKalender, string> = {
  penuh: "semua ibadah tercatat",
  sebagian: "sebagian tercatat",
  haid: "haid, sholat, puasa, dan tarawih tidak wajib",
  sakit: "sakit, belum ada catatan",
  kosong: "belum ada catatan",
  terlewat: "terlewat",
  mendatang: "belum tiba",
  "hari-ini": "hari ini",
};

export default function Ramadan({
  daftarTanggal,
  logs,
  hariIni,
  premium,
  khatam,
  kebiasaanRingkas,
  lynkUrl,
}: Props) {
  const peta = new Map(logs.map((item) => [item.tanggal, item]));
  const aktif = logs.filter(
    (item) => adaAktivitas(item.catatan) || item.catatan.condition !== null
  );
  const hariTercatat = aktif.length;
  const totalSholat = aktif.reduce(
    (total, item) => total + jumlahSholat(item.catatan),
    0
  );
  const totalPuasa = aktif.filter((item) => item.catatan.fasting).length;
  const totalHalaman = aktif.reduce(
    (total, item) => total + item.catatan.tilawah_pages,
    0
  );

  function statusHari(tanggal: string): StatusKalender {
    if (tanggal === hariIni) return "hari-ini";
    if (tanggal > hariIni) return "mendatang";

    const status = statusRekap(peta.get(tanggal));
    return status === "kosong" ? "terlewat" : status;
  }

  return (
    <>
      <section className={KARTU}>
        <h2 className="text-[16px] font-extrabold">Ringkasan 30 hari</h2>
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-5">
          <div>
            <dt className="text-[12px] text-muted">Hari tercatat</dt>
            <dd className="mt-1 text-[22px] font-extrabold leading-none tabular-nums">
              {hariTercatat}
              <span className="text-[13px] font-semibold text-muted">/30</span>
            </dd>
          </div>
          <div>
            <dt className="text-[12px] text-muted">Sholat</dt>
            <dd className="mt-1 text-[22px] font-extrabold leading-none tabular-nums">
              {totalSholat}
              <span className="text-[13px] font-semibold text-muted">/150</span>
            </dd>
          </div>
          <div>
            <dt className="text-[12px] text-muted">Puasa</dt>
            <dd className="mt-1 text-[22px] font-extrabold leading-none tabular-nums">
              {totalPuasa}
              <span className="text-[13px] font-semibold text-muted">/30</span>
            </dd>
          </div>
          <div>
            <dt className="text-[12px] text-muted">Tilawah</dt>
            <dd className="mt-1 text-[22px] font-extrabold leading-none tabular-nums">
              {totalHalaman}
              <span className="text-[13px] font-semibold text-muted">
                {" "}
                halaman
              </span>
            </dd>
          </div>
        </dl>
        {hariTercatat === 0 && (
          <p className="mt-3 text-[13px] text-muted">
            Belum ada catatan. Mulai dari halaman Hari ini.
          </p>
        )}
      </section>

      <section className={`${KARTU} bg-primary-dark text-white`}>
        <h2 className="text-[16px] font-extrabold">
          {premium ? "Akses Premium aktif" : "Simpan perjalanan Ramadanmu"}
        </h2>
        <p className="mt-1 text-[13px] text-muted-on-dark">
          {premium
            ? "Kode pembelianmu sudah terhubung ke akun ini."
            : "Unduh laporan PDF 30 hari, pantau statistik mingguan, dan kejar target khatam."}
        </p>
        {premium ? (
          <Link
            href="/laporan"
                className="tekan mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-amber px-5 text-[15px] font-bold text-ink hover:bg-amber-soft focus-visible:outline-white"
          >
            Buat laporan PDF
          </Link>
        ) : (
          <>
            {lynkUrl && (
              <a
                href={lynkUrl}
                target="_blank"
                rel="noopener noreferrer"
            className="tekan mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-amber px-5 text-[15px] font-bold text-ink hover:bg-amber-soft focus-visible:outline-white"
              >
                Buka Premium
              </a>
            )}
            <Link
              href="/klaim"
              className={`tekan inline-flex min-h-11 w-full items-center justify-center rounded-row bg-amber px-4 text-[13px] font-semibold text-ink ${
                lynkUrl ? "mt-2" : "mt-4"
              }`}
            >
              Sudah beli? Klaim akses
            </Link>
          </>
        )}
        <div className="mt-3">
          <KeteranganPremium onDark />
        </div>
      </section>

      <section className={KARTU}>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[16px] font-extrabold">Target khatam</h2>
          {!premium && (
            <span className="text-[12px] font-semibold text-muted">
              Premium
            </span>
          )}
        </div>
        {khatam ? (
          <div className="mt-3 space-y-1 text-[13px]">
            <p className="text-muted">
              Target:{" "}
              <span className="font-semibold text-ink">{khatam.target}</span> ·{" "}
              {khatam.total} halaman
            </p>
            <p className="text-muted">
              Terkumpul:{" "}
              <span className="font-semibold text-ink">{khatam.terkumpul}</span>{" "}
              halaman
            </p>
            <p className="text-muted">
              Sisa:{" "}
              <span className="font-semibold text-ink">{khatam.sisa}</span>{" "}
              halaman
            </p>
            <p className="text-[15px] font-extrabold text-ink">
              Perlu {khatam.perHari} halaman/hari
            </p>
            {kebiasaanRingkas.length > 0 && (
              <div className="pt-2">
                <p className="text-[13px] font-semibold text-muted">
                  Kebiasaan tambahan
                </p>
                <ul className="mt-1 space-y-1">
                  {kebiasaanRingkas.map((item) => (
                    <li key={item.nama} className="flex justify-between">
                      <span className="text-muted">{item.nama}</span>
                      <span className="font-semibold tabular-nums text-ink">
                        {item.jumlah} hari
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <p className="mt-2 text-[13px] text-muted">
            Buka Premium untuk target khatam dan kebiasaan tambahan.
          </p>
        )}
      </section>

      <section className={KARTU}>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[16px] font-extrabold">Kalender</h2>
          <p className="text-[12px] text-muted">30 hari</p>
        </div>

        <ul
          aria-label="Legenda kalender"
          className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-muted"
        >
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 rounded-[3px] bg-primary" />
            Penuh
          </li>
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 rounded-[3px] bg-partial" />
            Sebagian
          </li>
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 rounded-[3px] bg-line" />
            Haid
          </li>
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 rounded-[3px] bg-missed" />
            Sakit
          </li>
          <li className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-[3px] border border-line bg-bg"
            />
            Terlewat
          </li>
        </ul>

        <ol
          aria-label="Kalender 30 hari Ramadan"
          className="mt-3 grid grid-cols-6 gap-2"
        >
          {daftarTanggal.map((tanggal, indeks) => {
            const status = statusHari(tanggal);
            const label = labelTanggal(tanggal);

            return (
              <li
                key={tanggal}
                aria-label={`Hari ke-${indeks + 1}, ${label.angka} ${
                  label.bulan
                }: ${KETERANGAN_SEL[status]}`}
                className={`flex aspect-square items-center justify-center rounded-xl text-[12px] font-semibold tabular-nums ${KELAS_SEL[status]}`}
              >
                <span
                  aria-hidden="true"
                  className="flex flex-col items-center leading-none"
                >
                  <span>{indeks + 1}</span>
                  {(status === "haid" || status === "sakit") && (
                    <span className="mt-0.5 text-[8px] font-bold">
                      {status === "haid" ? "Haid" : "Sakit"}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
      </section>
    </>
  );
}
