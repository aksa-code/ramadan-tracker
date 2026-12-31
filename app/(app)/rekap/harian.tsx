import { adaAktivitas } from "@/lib/ibadah";
import IkonStreak from "../ikon-streak";
import {
  type LogRekap,
  type StatusHari,
  kekuranganHari,
  ringkasanHarian,
  statusHari,
} from "@/lib/rekap";
import {
  geserTanggal,
  hariKeRamadan,
  hitungStreak,
  labelTanggal,
} from "@/lib/tanggal";
import type { DataStory } from "@/lib/story";
import Story from "./story";

type Props = {
  logs: LogRekap[];
  hariIni: string;
  dalamRamadan: boolean;
};

const KARTU = "rounded-card bg-card p-5 shadow-card";

const KELAS_STATUS: Record<StatusHari, string> = {
  penuh: "bg-primary text-white",
  sebagian: "bg-partial text-[#0b3b24]",
  haid: "bg-line text-ink",
  sakit: "bg-missed text-ink",
  kosong: "border border-dashed border-dash bg-card text-muted",
};

const KETERANGAN_STATUS: Record<StatusHari, string> = {
  penuh: "semua ibadah tercatat",
  sebagian: "sebagian tercatat",
  haid: "haid, sholat, puasa, dan tarawih tidak wajib",
  sakit: "sakit, belum ada catatan",
  kosong: "belum ada catatan",
};

export default function Harian({ logs, hariIni, dalamRamadan }: Props) {
  const peta = new Map(logs.map((item) => [item.tanggal, item]));
  const logHariIni = peta.get(hariIni);
  const ringkasan = ringkasanHarian(logHariIni);
  const label = labelTanggal(hariIni);

  const tanggalPekan = Array.from({ length: 7 }, (_, indeks) =>
    geserTanggal(hariIni, indeks - 6)
  );
  const deret = tanggalPekan.map((tanggal) => {
    const log = peta.get(tanggal);
    return {
      tanggal,
      label: labelTanggal(tanggal),
      status: statusHari(log),
      kurang: kekuranganHari(log),
    };
  });
  const hariAktifPekan = deret.filter(
    (item) => item.status !== "kosong"
  ).length;
  const sebagianPekan = deret.filter((item) => item.status === "sebagian");

  const tanggalAktif = logs
    .filter(
      (item) =>
        adaAktivitas(item.catatan) || item.catatan.condition === "haid"
    )
    .map((item) => item.tanggal);
  const hariIniAktif =
    logHariIni !== undefined &&
    (adaAktivitas(logHariIni.catatan) ||
      logHariIni.catatan.condition === "haid");
  const streak = dalamRamadan
    ? hariIniAktif
      ? hitungStreak(tanggalAktif, hariIni)
      : hitungStreak(tanggalAktif, geserTanggal(hariIni, -1))
    : 0;
  const kondisiHariIni = logHariIni?.catatan.condition ?? null;

  const dataStory: DataStory = {
    tanggal: hariIni,
    hari: label.hari,
    angka: label.angka,
    bulan: label.bulan,
    dalamRamadan,
    hariKe: hariKeRamadan(hariIni),
    status: ringkasan.status,
    sholat: ringkasan.sholat,
    puasa: ringkasan.puasa,
    tarawih: logHariIni?.catatan.prayers.tarawih === true,
    haid: kondisiHariIni === "haid",
    tilawah: ringkasan.halaman,
    streak,
    deret: deret.map((item) => ({
      tanggal: item.tanggal,
      hari: item.label.hari,
      angka: item.label.angka,
      status: item.status,
    })),
  };

  return (
    <>
      <section className={KARTU}>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[16px] font-extrabold">Hari ini</h2>
          <p className="text-right text-[12px] text-muted">
            {label.hari}, {label.angka} {label.bulan}
          </p>
        </div>
        {kondisiHariIni === "haid" && (
          <p className="mt-3 rounded-row bg-bg px-3 py-2 text-[12px] leading-relaxed text-muted">
            Hari ini haid. Sholat, puasa, dan tarawih tidak wajib, streak tetap berjalan.
          </p>
        )}
        {kondisiHariIni === "sakit" && (
          <p className="mt-3 rounded-row bg-bg px-3 py-2 text-[12px] leading-relaxed text-muted">
            Hari ini sakit. Catat ibadah yang masih mampu dilakukan.
          </p>
        )}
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
              {kondisiHariIni === "haid"
                ? "Tidak wajib"
                : ringkasan.puasa
                  ? "Sudah"
                  : "Belum"}
            </dd>
          </div>
          <div>
            <dt className="text-[12px] text-muted">Tarawih</dt>
            <dd className="mt-1 text-[22px] font-extrabold leading-none">
              {kondisiHariIni === "haid"
                ? "Tidak wajib"
                : logHariIni?.catatan.prayers.tarawih
                  ? "Sudah"
                  : "Belum"}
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
          <div className="col-span-2">
            <dt className="text-[12px] text-muted">Beruntun</dt>
            <dd className="mt-1 flex items-center gap-2 text-[22px] font-extrabold leading-none tabular-nums">
              <span
                aria-hidden="true"
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-amber text-ink"
              >
                <IkonStreak streak={streak} className="size-5" />
              </span>
              {streak}
              <span className="text-[13px] font-semibold text-muted">
                hari
              </span>
            </dd>
          </div>
        </dl>
        <div className="mt-5 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[13px] font-bold">Bagikan hari ini</p>
            <p className="text-[12px] leading-relaxed text-muted">
              Simpan ringkasan hari ini sebagai gambar 9:16.
            </p>
          </div>
          <Story data={dataStory} />
        </div>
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
                className={`flex aspect-square w-full flex-col items-center justify-center rounded-xl text-[11px] font-semibold leading-none tabular-nums ${KELAS_STATUS[item.status]}`}
              >
                <span>{item.label.angka}</span>
                {(item.status === "haid" || item.status === "sakit") && (
                  <span className="mt-0.5 text-[9px] font-bold">
                    {item.status === "haid" ? "Haid" : "Sakit"}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ol>
        {sebagianPekan.length > 0 && (
          <div className="mt-4">
            <h3 className="text-[12px] font-semibold text-muted">
              Belum tercatat
            </h3>
            <ul className="mt-1.5 space-y-1" aria-label="Ibadah belum tercatat">
              {sebagianPekan.map((item) => (
                <li
                  key={item.tanggal}
                  className="text-[12px] leading-relaxed text-muted"
                >
                  <span className="font-semibold text-ink">
                    {item.label.hari}, {item.label.angka} {item.label.bulan}
                  </span>
                  {`: ${item.kurang.join(", ")}`}
                </li>
              ))}
            </ul>
          </div>
        )}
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
              className="size-2.5 rounded-[3px] border border-dashed border-dash bg-card"
            />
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
