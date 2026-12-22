"use client";

import Link from "next/link";
import { useState } from "react";
import { TOTAL_HALAMAN, type SurahQuran } from "@/lib/quran";

type Tab = "halaman" | "surah";

type Props = {
  halaman: number;
  surahAktifId: number | null;
  daftarSurah: SurahQuran[];
};

export default function NavigasiQuran({
  halaman,
  surahAktifId,
  daftarSurah,
}: Props) {
  const [terbuka, setTerbuka] = useState(false);
  const [tab, setTab] = useState<Tab>("halaman");
  const [teksHalaman, setTeksHalaman] = useState(String(halaman));
  const [cari, setCari] = useState("");

  const angkaHalaman = Number(teksHalaman);
  const halamanSlider =
    Number.isInteger(angkaHalaman) &&
    angkaHalaman >= 1 &&
    angkaHalaman <= TOTAL_HALAMAN
      ? angkaHalaman
      : halaman;

  const kataKunci = cari.trim().toLowerCase();
  const surahTersaring = daftarSurah.filter((surah) => {
    if (!kataKunci) return true;
    return (
      surah.nama.toLowerCase().includes(kataKunci) ||
      surah.arti.toLowerCase().includes(kataKunci) ||
      surah.namaArab.includes(kataKunci) ||
      String(surah.id).includes(kataKunci)
    );
  });

  const surahAktif = daftarSurah.find((surah) => surah.id === surahAktifId);

  return (
    <section aria-labelledby="judul-navigasi-quran">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="judul-navigasi-quran" className="text-[15px] font-extrabold">
            Pindah halaman atau surah
          </h2>
          <p className="mt-0.5 truncate text-[13px] text-muted">
            Halaman {halaman}
            {surahAktif ? ` • ${surahAktif.nama}` : ""}
          </p>
        </div>
        <button
          type="button"
          aria-expanded={terbuka}
          aria-controls="panel-navigasi-quran"
          onClick={() => setTerbuka((nilai) => !nilai)}
          className={`inline-flex min-h-11 shrink-0 items-center justify-center rounded-full px-4 text-[13px] font-bold transition-colors ${
            terbuka
              ? "border border-line text-muted hover:bg-bg hover:text-ink"
              : "bg-primary text-white hover:bg-primary-dark"
          }`}
        >
          {terbuka ? "Tutup" : "Pilih"}
        </button>
      </div>

      <div id="panel-navigasi-quran" hidden={!terbuka} className="mt-3">
        <div
          role="group"
          aria-label="Pilih cara pindah"
          className="grid grid-cols-2 gap-1 rounded-full bg-bg p-1"
        >
        <button
          type="button"
          aria-pressed={tab === "halaman"}
          onClick={() => setTab("halaman")}
          className={`min-h-11 rounded-full px-3 text-[13px] transition-colors ${
            tab === "halaman"
              ? "bg-white font-extrabold text-primary-dark shadow-row"
              : "font-semibold text-muted hover:text-ink"
          }`}
        >
          Halaman
        </button>
        <button
          type="button"
          aria-pressed={tab === "surah"}
          onClick={() => setTab("surah")}
          className={`min-h-11 rounded-full px-3 text-[13px] transition-colors ${
            tab === "surah"
              ? "bg-white font-extrabold text-primary-dark shadow-row"
              : "font-semibold text-muted hover:text-ink"
          }`}
        >
          Surah
        </button>
      </div>

      <div hidden={tab !== "halaman"} className="mt-4 space-y-4">
        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label
              htmlFor="geser-halaman"
              className="text-[13px] font-semibold text-muted"
            >
              Geser halaman
            </label>
            <span className="text-[13px] font-bold tabular-nums text-ink">
              {halamanSlider} / {TOTAL_HALAMAN}
            </span>
          </div>
          <input
            id="geser-halaman"
            type="range"
            min={1}
            max={TOTAL_HALAMAN}
            step={1}
            value={halamanSlider}
            onChange={(event) => setTeksHalaman(event.target.value)}
            aria-valuetext={`Halaman ${halamanSlider}`}
            className="mt-2 h-11 w-full accent-primary"
          />
        </div>

        <form action="/quran" method="get" className="space-y-2">
          <label
            htmlFor="lompat-halaman"
            className="block text-[13px] font-semibold text-muted"
          >
            Atau ketik nomor halaman
          </label>
          <div className="flex gap-2">
            <input
              id="lompat-halaman"
              name="hal"
              type="number"
              inputMode="numeric"
              min={1}
              max={TOTAL_HALAMAN}
              required
              value={teksHalaman}
              onChange={(event) => setTeksHalaman(event.target.value)}
              className="min-h-12 w-full min-w-0 rounded-row border border-control bg-card px-3 text-[16px] text-ink"
            />
            <button
              type="submit"
              className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-full bg-primary px-5 text-[14px] font-bold text-white transition-colors hover:bg-primary-dark"
            >
              Buka
            </button>
          </div>
        </form>
      </div>

      <div hidden={tab !== "surah"} className="mt-4 space-y-3">
        {daftarSurah.length === 0 ? (
          <p role="alert" className="text-[13px] leading-relaxed text-muted">
            Daftar surah belum bisa dimuat. Muat ulang halaman untuk mencoba
            lagi.
          </p>
        ) : (
          <>
            <div>
              <label
                htmlFor="cari-surah"
                className="block text-[13px] font-semibold text-muted"
              >
                Cari surah
              </label>
              <input
                id="cari-surah"
                type="search"
                value={cari}
                onChange={(event) => setCari(event.target.value)}
                placeholder="Nama atau nomor surah"
                autoComplete="off"
                className="mt-2 min-h-12 w-full min-w-0 rounded-row border border-control bg-card px-3 text-[16px] text-ink placeholder:text-muted"
              />
            </div>

            {surahTersaring.length === 0 ? (
              <div>
                <p className="text-[13px] leading-relaxed text-muted">
                  Surah tidak ditemukan. Coba nama atau nomor lain.
                </p>
                <button
                  type="button"
                  onClick={() => setCari("")}
                  className="mt-2 inline-flex min-h-11 items-center text-[13px] font-semibold text-primary underline decoration-primary/30 underline-offset-4"
                >
                  Hapus pencarian
                </button>
              </div>
            ) : (
              <ul className="max-h-72 space-y-1 overflow-y-auto pr-1">
                {surahTersaring.map((surah) => {
                  const aktif = surah.id === surahAktifId;
                  return (
                    <li key={surah.id}>
                      <Link
                        href={`/quran?hal=${surah.mulaiHalaman}`}
                        prefetch={false}
                        aria-current={aktif ? "page" : undefined}
                        className={`flex min-h-12 items-center gap-3 rounded-row px-3 py-2 transition-colors ${
                          aktif ? "bg-primary-dark text-white" : "hover:bg-bg"
                        }`}
                      >
                        <span
                          className={`flex size-8 shrink-0 items-center justify-center rounded-full text-[12px] font-bold tabular-nums ${
                            aktif
                              ? "bg-white/15 text-white"
                              : "bg-bg text-primary-dark"
                          }`}
                        >
                          {surah.id}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14px] font-bold">
                            {surah.nama}
                          </span>
                          <span
                            className={`mt-0.5 block truncate text-[12px] ${
                              aktif ? "text-muted-on-dark" : "text-muted"
                            }`}
                          >
                            {surah.arti} • hal. {surah.mulaiHalaman}
                          </span>
                        </span>
                        <span
                          lang="ar"
                          dir="rtl"
                          className={`shrink-0 font-arabic text-[19px] leading-none ${
                            aktif ? "text-white" : "text-primary-dark"
                          }`}
                        >
                          {surah.namaArab}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </div>
      </div>
    </section>
  );
}
