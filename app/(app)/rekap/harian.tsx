import { adaAktivitas } from "@/lib/ibadah";
import {
  type LogRekap,
  type StatusHari,
  ringkasanHarian,
  statusHari,
} from "@/lib/rekap";
import {
  geserTanggal,
  hitungStreak,
  labelTanggal,
} from "@/lib/tanggal";

type Props = {
  logs: LogRekap[];
  hariIni: string;
};

const KARTU = "rounded-card bg-card p-5 shadow-card";

const KELAS_STATUS: Record<StatusHari, string> = {
  penuh: "bg-primary text-white",
  sebagian: "bg-partial text-[#0b3b24]",
  kosong: "bg-missed text-muted",
};

const KETERANGAN_STATUS: Record<StatusHari, string> = {
  penuh: "kelima sholat tercatat",
  sebagian: "sebagian tercatat",
  kosong: "belum ada catatan",
};

export default function Harian({ logs, hariIni }: Props) {
  const peta = new Map(logs.map((item) => [item.tanggal, item]));
  const logHariIni = peta.get(hariIni);
  const ringkasan = ringkasanHarian(logHariIni);
  const label = labelTanggal(hariIni);

  const tanggalPekan = Array.from({ length: 7 }, (_, indeks) =>
    geserTanggal(hariIni, indeks - 6)
  );
  const deret = tanggalPekan.map((tanggal) => ({
    tanggal,
    label: labelTanggal(tanggal),
    status: statusHari(peta.get(tanggal)),
  }));
  const hariAktifPekan = deret.filter(
    (item) => item.status !== "kosong"
  ).length;

  const tanggalAktif = logs
    .filter((item) => adaAktivitas(item.catatan))
    .map((item) => item.tanggal);
  const streak =
    logHariIni && adaAktivitas(logHariIni.catatan)
      ? hitungStreak(tanggalAktif, hariIni)
      : hitungStreak(tanggalAktif, geserTanggal(hariIni, -1));

  return (
    <>
      <section className={KARTU}>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[16px] font-extrabold">Hari ini</h2>
          <p className="text-right text-[12px] text-muted">
            {label.hari}, {label.angka} {label.bulan}
          </p>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-5">
          <div>
            <dt className="text-[12px] text-muted">Sholat</dt>
            <dd className="mt-1 text-[22px] font-extrabold leading-none tabular-nums">
              {ringkasan.sholat}
              <span className="text-[13px] font-semibold text-muted">/5</span>
            </dd>
          </div>
          <div>
            <dt className="text-[12px] text-muted">Puasa</dt>
            <dd className="mt-1 text-[22px] font-extrabold leading-none">
              {ringkasan.puasa ? "Sudah" : "Belum"}
            </dd>
          </div>
          <div>
            <dt className="text-[12px] text-muted">Tilawah</dt>
            <dd className="mt-1 text-[22px] font-extrabold leading-none tabular-nums">
              {ringkasan.halaman}
              <span className="text-[13px] font-semibold text-muted">
                {" "}
                halaman
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-[12px] text-muted">Beruntun</dt>
            <dd className="mt-1 text-[22px] font-extrabold leading-none tabular-nums">
              {streak}
              <span className="text-[13px] font-semibold text-muted">
                {" "}
                hari
              </span>
            </dd>
          </div>
        </dl>
      </section>

      <section className={KARTU}>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[16px] font-extrabold">7 hari terakhir</h2>
          <p className="text-[12px] text-muted">
            {hariAktifPekan} hari tercatat
          </p>
        </div>
        <ol
          className="mt-4 grid grid-cols-7 gap-1"
          aria-label="Status 7 hari terakhir"
        >
          {deret.map((item) => (
            <li
              key={item.tanggal}
              aria-label={`${item.label.hari}, ${item.label.angka} ${item.label.bulan}: ${KETERANGAN_STATUS[item.status]}`}
              className="flex flex-col items-center gap-1.5"
            >
              <span
                aria-hidden="true"
                className="text-[11px] font-semibold text-muted"
              >
                {item.label.hari.slice(0, 3)}
              </span>
              <span
                aria-hidden="true"
                className={`flex aspect-square w-full items-center justify-center rounded-xl text-[11px] font-semibold tabular-nums ${KELAS_STATUS[item.status]}`}
              >
                {item.label.angka}
              </span>
            </li>
          ))}
        </ol>
        <ul
          aria-label="Keterangan status"
          className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted"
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
            <span aria-hidden="true" className="size-2.5 rounded-[3px] bg-missed" />
            Kosong
          </li>
        </ul>
        {hariAktifPekan < 7 && (
          <p className="mt-3 text-[12px] text-muted">
            {hariAktifPekan === 0
              ? "Belum ada catatan pekan ini. Mulai dari halaman Hari ini."
              : "Catatan pekan ini masih sedikit. Terus catat tiap hari agar rekapnya makin lengkap."}
          </p>
        )}
      </section>
    </>
  );
}
