import Link from "next/link";
import KeteranganPremium from "@/components/keterangan-premium";

type Props = {
  lynkUrl: string;
};

const KARTU = "rounded-card bg-card p-5 shadow-card";

const CONTOH_SHOLAT = [
  { nama: "Subuh", persen: 57 },
  { nama: "Dzuhur", persen: 71 },
  { nama: "Ashar", persen: 86 },
  { nama: "Maghrib", persen: 100 },
  { nama: "Isya", persen: 71 },
];

const CONTOH_BATANG = [60, 80, 40, 100, 80, 60, 100];

export default function MingguanTerkunci({ lynkUrl }: Props) {
  return (
    <section className={KARTU}>
      <h2 className="text-[16px] font-extrabold">Rekap mingguan</h2>
      <p className="mt-1 text-[13px] text-muted">
        Statistik rinci 7 hari terakhir untuk akun Premium.
      </p>

      <p className="mt-4 text-[12px] font-semibold text-muted">
        Pratinjau tampilan (contoh)
      </p>
      <div
        aria-hidden="true"
        className="pointer-events-none mt-2 select-none blur-[3px]"
      >
        <div className="rounded-row border border-line bg-bg p-4">
          <div className="flex h-20 items-end gap-2">
            {CONTOH_BATANG.map((tinggi, indeks) => (
              <div key={indeks} className="flex h-full flex-1 items-end">
                <div
                  className="w-full rounded-xl bg-primary"
                  style={{ height: `${tinggi}%` }}
                />
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-2">
            {CONTOH_SHOLAT.map((item) => (
              <div key={item.nama} className="flex items-center gap-3">
                <span className="w-16 shrink-0 text-[12px] text-muted">
                  {item.nama}
                </span>
                <div className="h-2 flex-1 rounded-full bg-line">
                  <div
                    className="h-2 rounded-full bg-primary"
                    style={{ width: `${item.persen}%` }}
                  />
                </div>
                <span className="w-9 shrink-0 text-right text-[12px] tabular-nums text-ink">
                  {item.persen}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ul className="mt-4 space-y-1 text-[13px] text-muted">
        <li>Grafik sholat 7 hari terakhir</li>
        <li>Konsistensi tiap sholat dan tilawah</li>
        <li>Hari terbaik pekan ini</li>
      </ul>

      <div className="mt-4 flex flex-col gap-2">
        {lynkUrl && (
          <a
            href={lynkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="tekan inline-flex min-h-12 w-full items-center justify-center rounded-full bg-primary px-5 text-[15px] font-bold text-white hover:bg-primary-dark"
          >
            Buka Premium
          </a>
        )}
        <Link
          href="/klaim"
          className="tekan inline-flex min-h-11 items-center justify-center rounded-row text-[13px] font-semibold text-muted underline decoration-line underline-offset-4 hover:text-ink"
        >
          Sudah beli? Klaim akses
        </Link>
      </div>

      <div className="mt-3">
        <KeteranganPremium />
      </div>
    </section>
  );
}
