import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  TOTAL_HALAMAN,
  halamanSetelahTerakhir,
  keAngkaArab,
  parseHalaman,
  rencanaSinkronQuran,
  type HalamanQuran,
  type SurahQuran,
} from "@/lib/quran";
import { ambilDaftarSurah, ambilHalamanQuran } from "@/lib/quran-api";
import { createClient } from "@/lib/supabase/server";
import { tanggalHariIni } from "@/lib/tanggal";
import LembarQuran from "./lembar";
import NavigasiQuran from "./navigasi";
import PelacakQuran from "./pelacak";

export const metadata: Metadata = { title: "Al-Quran" };
export const instant = false;

async function muatHalaman(nomor: number): Promise<HalamanQuran | null> {
  try {
    return await ambilHalamanQuran(nomor);
  } catch (error) {
    console.error("Gagal memuat halaman Al-Quran:", error);
    return null;
  }
}

function TombolHalaman({
  nomor,
  arah,
  varian = "gelap",
}: {
  nomor: number | null;
  arah: "sebelumnya" | "berikutnya";
  varian?: "gelap" | "terang";
}) {
  const label = arah === "sebelumnya" ? "Sebelumnya" : "Berikutnya";

  if (nomor === null) {
    return (
      <span
        aria-disabled="true"
        className={`flex min-h-11 items-center justify-center rounded-full border px-4 text-[13px] font-semibold opacity-60 ${
          varian === "gelap"
            ? "border-white/20 text-muted-on-dark"
            : "border-control text-control"
        }`}
      >
        {label}
      </span>
    );
  }

  return (
    <Link
      href={`/quran?hal=${nomor}`}
      aria-label={`${label}, halaman ${nomor}`}
      className={`flex min-h-11 items-center justify-center rounded-full px-4 text-[13px] font-semibold transition-colors ${
        varian === "gelap"
          ? "bg-white/10 text-white hover:bg-white/20 focus-visible:outline-white"
          : "border border-primary bg-card text-primary hover:bg-partial focus-visible:outline-primary"
      }`}
    >
      {label}
    </Link>
  );
}

export default async function QuranPage({
  searchParams,
}: {
  searchParams: Promise<{ hal?: string | string[] }>;
}) {
  await connection();
  const supabase = await createClient();
  const {
    data,
  } = await supabase.auth.getClaims();
  const user = data?.claims;

  if (!user) redirect("/login");

  const { hal } = await searchParams;
  const diminta = parseHalaman(hal);
  const halamanDiminta = diminta === null ? null : muatHalaman(diminta);
  const hariIni = tanggalHariIni();

  const [profilRes, daftarSurah] = await Promise.all([
    supabase
      .from("profiles")
      .select("is_premium")
      .eq("id", user.sub)
      .maybeSingle(),
    ambilDaftarSurah().catch((error) => {
      console.error("Gagal memuat daftar surah:", error);
      return [] as SurahQuran[];
    }),
  ]);

  const premium = !profilRes.error && profilRes.data?.is_premium === true;
  let halamanHariIni: number[] = [];
  let halamanTerakhir = 0;

  if (premium) {
    const [logRes, bacaRes] = await Promise.all([
      supabase
        .from("daily_logs")
        .select("log_date,tilawah_pages")
        .eq("user_id", user.sub)
        .gt("tilawah_pages", 0),
      supabase
        .from("quran_reads")
        .select("read_date,page")
        .eq("user_id", user.sub),
    ]);

    let baca = (bacaRes.data ?? []).map((r) => ({
      read_date: String(r.read_date),
      page: Number(r.page),
    }));

    if (!logRes.error && !bacaRes.error) {
      const rencana = rencanaSinkronQuran(
        (logRes.data ?? []).map((r) => ({
          log_date: String(r.log_date),
          tilawah_pages: Number(r.tilawah_pages),
        })),
        baca
      );

      const hapusPerTanggal = new Map<string, number[]>();
      for (const row of rencana.hapus) {
        const daftar = hapusPerTanggal.get(row.read_date) ?? [];
        daftar.push(row.page);
        hapusPerTanggal.set(row.read_date, daftar);
      }
      let sinkron = true;
      for (const [tanggal, halaman] of hapusPerTanggal) {
        const { error } = await supabase
          .from("quran_reads")
          .delete()
          .eq("user_id", user.sub)
          .eq("read_date", tanggal)
          .in("page", halaman);
        if (error) {
          console.error("Gagal menyinkronkan bacaan Quran:", error.code);
          sinkron = false;
          break;
        }
      }
      if (sinkron && rencana.hapus.length > 0) {
        baca = baca.filter(
          (row) =>
            !rencana.hapus.some(
              (hapus) =>
                hapus.read_date === row.read_date && hapus.page === row.page
            )
        );
      }

      if (sinkron && rencana.tambah.length > 0) {
        const { error } = await supabase.from("quran_reads").upsert(
          rencana.tambah.map((row) => ({ user_id: user.sub, ...row })),
          { onConflict: "user_id,read_date,page", ignoreDuplicates: true }
        );
        if (error) {
          console.error("Gagal menyinkronkan bacaan Quran:", error.code);
        } else {
          baca = [...baca, ...rencana.tambah];
        }
      }
    } else {
      if (logRes.error) console.error("Gagal memuat log tilawah:", logRes.error.code);
      if (bacaRes.error) console.error("Gagal memuat tanda Quran:", bacaRes.error.code);
    }

    const sah = baca.filter(
      (row) =>
        row.read_date &&
        Number.isInteger(row.page) &&
        row.page >= 1 &&
        row.page <= TOTAL_HALAMAN
    );
    halamanHariIni = [
      ...new Set(
        sah
          .filter((row) => row.read_date === hariIni)
          .map((row) => row.page)
      ),
    ].sort((a, b) => a - b);
    halamanTerakhir = sah.reduce((maks, row) => Math.max(maks, row.page), 0);
  }

  const nomor =
    diminta ??
    (premium ? halamanSetelahTerakhir(halamanTerakhir) : 1);

  const isi = halamanDiminta ? await halamanDiminta : await muatHalaman(nomor);

  const petaSurah = new Map(daftarSurah.map((surah) => [surah.id, surah]));
  const surahAktif = isi?.ayat[0] ? petaSurah.get(isi.ayat[0].surah) : undefined;
  const mulaiDiAwalSurah = isi?.ayat[0]?.nomor === 1;
  const jumlahHariIni = halamanHariIni.length;
  const terakhirHariIni = halamanHariIni.reduce(
    (maks, halaman) => Math.max(maks, halaman),
    0
  );
  const ditandai = halamanHariIni.includes(nomor);

  return (
    <div className="lg:grid lg:grid-cols-[360px_1fr] lg:items-start lg:gap-6 lg:pt-6 xl:grid-cols-[380px_1fr]">
      <div className="lg:sticky lg:top-[88px] lg:space-y-4">
        <header className="rounded-b-[32px] bg-primary-dark px-5 pb-6 pt-6 text-white lg:rounded-[32px]">
          <p className="text-[12px] text-muted-on-dark">Al-Quran</p>
          <h1 className="mt-1 text-[30px] font-extrabold leading-tight tracking-[-0.02em]">
            Halaman {nomor}
          </h1>
          <p className="mt-1 text-[12px] leading-relaxed text-muted-on-dark">
            {surahAktif ? `Surah ${surahAktif.nama} • ` : ""}
            {isi?.juz ? `Juz ${isi.juz} • ` : ""}
            {nomor} dari {TOTAL_HALAMAN} halaman
          </p>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <TombolHalaman
              nomor={nomor > 1 ? nomor - 1 : null}
              arah="sebelumnya"
            />
            <TombolHalaman
              nomor={nomor < TOTAL_HALAMAN ? nomor + 1 : null}
              arah="berikutnya"
            />
          </div>
        </header>

        <section className="mx-5 mt-4 rounded-card bg-card p-5 shadow-card lg:mx-0 lg:mt-0">
          <NavigasiQuran
            key={nomor}
            halaman={nomor}
            surahAktifId={surahAktif?.id ?? null}
            daftarSurah={daftarSurah}
          />
        </section>
      </div>

      <div className="space-y-4 px-5 pt-4 lg:px-0 lg:pt-0">
        {isi && isi.ayat.length > 0 ? (
          <LembarQuran nomor={nomor}>
            {!mulaiDiAwalSurah && surahAktif ? (
              <div className="mb-4 rounded-row bg-bg px-4 py-3 text-center">
                <p className="text-[11px] font-semibold text-muted">
                  Lanjutan surah
                </p>
                <h2 className="mt-0.5 text-[15px] font-extrabold text-ink">
                  {surahAktif.nama}
                </h2>
              </div>
            ) : null}

            {isi.ayat.map((ayat, indeks) => {
              const surah = petaSurah.get(ayat.surah);
              const awalSurah = ayat.nomor === 1;

              return (
                <div
                  key={ayat.kunci}
                  className={
                    indeks > 0
                      ? "mt-5 border-t border-line pt-5"
                      : undefined
                  }
                >
                  {awalSurah && surah ? (
                    <div className="mb-4 rounded-row bg-bg px-4 py-4 text-center">
                      <p
                        lang="ar"
                        dir="rtl"
                        className="font-arabic text-[30px] leading-[1.6] text-primary-dark"
                      >
                        {surah.namaArab}
                      </p>
                      <h2 className="mt-1 text-[16px] font-extrabold text-ink">
                        {surah.nama}
                      </h2>
                      <p className="mt-0.5 text-[12px] text-muted">
                        {surah.arti}
                      </p>
                    </div>
                  ) : null}

                  {awalSurah && surah?.bismillah ? (
                    <p
                      lang="ar"
                      dir="rtl"
                      className="mb-5 text-center font-arabic text-[26px] leading-[1.9] text-primary-dark"
                    >
                      بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                    </p>
                  ) : null}

                  <p
                    lang="ar"
                    dir="rtl"
                    style={{ fontSize: "var(--ukuran-arab)" }}
                    className="font-arabic text-right leading-[2.05] text-ink"
                  >
                    {ayat.arab}{" "}
                    <span aria-hidden="true" className="text-primary">
                      {`﴿${keAngkaArab(ayat.nomor)}﴾`}
                    </span>
                  </p>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">
                    <span className="sr-only">{`Ayat ${ayat.nomor} surah ${ayat.surah}. `}</span>
                    <span
                      aria-hidden="true"
                      className="mr-1.5 font-semibold text-primary-dark"
                    >
                      {ayat.surah}:{ayat.nomor}
                    </span>
                    {ayat.terjemahan}
                  </p>
                </div>
              );
            })}
          </LembarQuran>
        ) : (
          <article
            aria-label={`Halaman ${nomor}`}
            className="rounded-card bg-card p-5 shadow-card"
          >
            {!isi ? (
              <div role="alert">
                <h2 className="text-[16px] font-extrabold">
                  Halaman gagal dimuat.
                </h2>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">
                  Periksa koneksi, lalu coba muat ulang halaman ini.
                </p>
                <Link
                  href={`/quran?hal=${nomor}`}
                  className="mt-3 inline-flex min-h-11 items-center rounded-full bg-primary px-4 text-[13px] font-bold text-white transition-colors hover:bg-primary-dark"
                >
                  Coba lagi
                </Link>
              </div>
            ) : (
              <div>
                <h2 className="text-[16px] font-extrabold">Halaman kosong.</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">
                  Belum ada ayat yang bisa ditampilkan di halaman ini.
                </p>
                <Link
                  href="/quran?hal=1"
                  className="mt-3 inline-flex min-h-11 items-center rounded-full bg-primary px-4 text-[13px] font-bold text-white transition-colors hover:bg-primary-dark"
                >
                  Buka halaman 1
                </Link>
              </div>
            )}
          </article>
        )}

        {!premium ? (
          <div className="px-1">
            <p className="text-[12px] leading-relaxed text-muted">
              Tracking bacaan harian tersedia untuk akun Premium.
            </p>
            <Link
              href="/klaim"
              className="mt-2 inline-flex min-h-11 items-center justify-center rounded-full border border-primary bg-card px-4 text-[13px] font-semibold text-primary transition-colors hover:bg-partial focus-visible:outline-primary"
            >
              Lihat akses
            </Link>
          </div>
        ) : null}

        {premium ? (
          <PelacakQuran
            key={nomor}
            halaman={nomor}
            awalDitandai={ditandai}
            awalJumlah={jumlahHariIni}
            awalTerakhir={terakhirHariIni}
          />
        ) : null}

        <nav
          aria-label="Pindah halaman Al-Quran"
          className="grid grid-cols-2 gap-2"
        >
          <TombolHalaman
            nomor={nomor > 1 ? nomor - 1 : null}
            arah="sebelumnya"
            varian="terang"
          />
          <TombolHalaman
            nomor={nomor < TOTAL_HALAMAN ? nomor + 1 : null}
            arah="berikutnya"
            varian="terang"
          />
        </nav>
      </div>
    </div>
  );
}
