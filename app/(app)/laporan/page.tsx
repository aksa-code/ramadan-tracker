import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import KeteranganPremium from "@/components/keterangan-premium";
import { SHOLAT, normalisasiCatatan } from "@/lib/ibadah";
import type { LaporanPdfData } from "@/lib/laporan-pdf";
import { ringkasanLaporan, type LogRekap } from "@/lib/rekap";
import { createClient } from "@/lib/supabase/server";
import {
  DURASI_RAMADAN,
  LABEL_RAMADAN,
  daftarTanggalRamadan,
  geserTanggal,
  labelTanggal,
  tanggalHariIni,
} from "@/lib/tanggal";
import TombolUnduhPdf from "./tombol-unduh-pdf";

export const metadata: Metadata = { title: "Laporan" };
export const instant = false;

function tanggalNyata(nilai: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nilai)) return false;
  const [tahun, bulan, hari] = nilai.split("-").map(Number);
  const waktu = Date.UTC(tahun, bulan - 1, hari);
  return new Date(waktu).toISOString().slice(0, 10) === nilai;
}

export default async function LaporanPage({
  searchParams,
}: {
  searchParams: Promise<{ mulai?: string | string[] }>;
}) {
  await connection();
  const supabase = await createClient();
  const {
    data,
  } = await supabase.auth.getClaims();
  const user = data?.claims;

  if (!user) redirect("/login");

  const params = await searchParams;
  const mulaiParam = Array.isArray(params.mulai)
    ? params.mulai[0]
    : params.mulai;
  const mulaiKustom =
    typeof mulaiParam === "string" && tanggalNyata(mulaiParam)
      ? mulaiParam
      : null;

  const daftarTanggal = mulaiKustom
    ? Array.from({ length: DURASI_RAMADAN }, (_, indeks) =>
        geserTanggal(mulaiKustom, indeks)
      )
    : daftarTanggalRamadan();
  const tanggalAwal = daftarTanggal[0];
  const tanggalAkhir = daftarTanggal[daftarTanggal.length - 1];

  const [profilRes, logsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("is_premium")
      .eq("id", user.sub)
      .maybeSingle(),
    supabase
      .from("daily_logs")
      .select("log_date,prayers,fasting,tilawah_pages,note,condition,extras")
      .eq("user_id", user.sub)
      .gte("log_date", tanggalAwal)
      .lte("log_date", tanggalAkhir)
      .order("log_date", { ascending: true }),
  ]);

  if (profilRes.error) {
    console.error("Gagal memuat profil laporan:", profilRes.error.code);
    redirect("/rekap?tab=ramadan");
  }

  if (profilRes.data?.is_premium !== true) {
    redirect("/rekap?tab=ramadan");
  }

  if (logsRes.error) {
    console.error("Gagal memuat catatan laporan:", logsRes.error.code);
    throw new Error("Gagal memuat laporan.");
  }

  const logs: LogRekap[] = (logsRes.data ?? []).map((baris) => ({
    tanggal: baris.log_date as string,
    catatan: normalisasiCatatan(baris),
  }));
  const peta = new Map(logs.map((item) => [item.tanggal, item]));
  const ringkasan = ringkasanLaporan(logs, daftarTanggal);
  const catatanHarian = logs
    .filter((item) => item.catatan.note.trim().length > 0)
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  const tanggalDibuat = tanggalHariIni();

  const metadataPengguna = user.user_metadata as
    | { full_name?: unknown; name?: unknown }
    | undefined;
  const namaAtauEmail =
    (typeof metadataPengguna?.full_name === "string" &&
      metadataPengguna.full_name.trim()) ||
    (typeof metadataPengguna?.name === "string" &&
      metadataPengguna.name.trim()) ||
    user.email ||
    "Pengguna";

  const kotakRingkasan = [
    {
      label: "Hari ibadah lengkap",
      nilai: `${ringkasan.hariLengkap}/${ringkasan.hariWajib}`,
    },
    {
      label: "Sholat tercatat",
      nilai: `${ringkasan.totalSholat}/${ringkasan.totalSholatMaksimal}`,
    },
    {
      label: "Hari puasa",
      nilai: `${ringkasan.hariPuasa}/${ringkasan.hariWajib}`,
    },
    {
      label: "Total halaman tilawah",
      nilai: `${ringkasan.totalHalaman} halaman`,
    },
    {
      label: "Beruntun terpanjang",
      nilai: `${ringkasan.beruntunTerpanjang} hari`,
    },
  ];
  const persenLengkap =
    ringkasan.hariWajib > 0
      ? Math.round((ringkasan.hariLengkap / ringkasan.hariWajib) * 100)
      : 0;

  const dataPdf: LaporanPdfData = {
    label: "Tracker Ramadan",
    judul: `Laporan Ibadah ${LABEL_RAMADAN}`,
    nama: namaAtauEmail,
    periode: `${tanggalAwal} sampai ${tanggalAkhir}`,
    dibuat: tanggalDibuat,
    ringkasan: kotakRingkasan.map(({ label, nilai }) => ({ label, nilai })),
    baris: daftarTanggal.map((tanggal) => {
      const catatan = peta.get(tanggal)?.catatan;
      const label = labelTanggal(tanggal);
      return {
        hari: label.hari,
        tanggal: `${label.angka} ${label.bulan}`,
        sholat: SHOLAT.map(({ kunci }) => catatan?.prayers[kunci] === true),
        puasa: catatan?.fasting === true,
        tarawih: catatan?.prayers.tarawih === true,
        kondisi: catatan?.condition ?? null,
        tilawah: catatan ? catatan.tilawah_pages : null,
      };
    }),
    catatan: catatanHarian.map((item) => {
      const label = labelTanggal(item.tanggal);
      return {
        tanggal: `${label.hari}, ${label.angka} ${label.bulan}`,
        isi: item.catatan.note,
      };
    }),
  };

  return (
    <div className="w-full px-4 pb-8 pt-4">
      <nav aria-label="Navigasi laporan" className="mb-3">
        <Link
          href="/rekap?tab=ramadan"
          className="tekan inline-flex min-h-11 items-center text-[13px] font-semibold text-muted hover:text-ink"
        >
          Kembali ke Rekap
        </Link>
      </nav>

      <header className="rounded-[32px] bg-primary-dark p-5 text-white shadow-card">
        <div className="grid gap-6">
          <div className="min-w-0">
            <p className="text-[12px] font-semibold text-muted-on-dark">
              Tracker Ramadan
            </p>
            <h1 className="mt-1 text-[28px] font-extrabold leading-tight tracking-[-0.02em]">
              Laporan Ibadah {LABEL_RAMADAN}
            </h1>
            <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-muted-on-dark">
              Rekap 30 hari sholat, puasa, tarawih, dan tilawah, siap diunduh
              sebagai PDF satu halaman A4.
            </p>
          </div>
          <div>
            <TombolUnduhPdf data={dataPdf} />
          </div>
        </div>

        <div className="mt-5">
          <KeteranganPremium onDark />
        </div>

        <dl className="mt-6 grid gap-4 border-t border-white/15 pt-5 text-[13px]">
          <div className="min-w-0">
            <dt className="text-[11px] text-muted-on-dark">Pengguna</dt>
            <dd className="mt-0.5 break-all font-semibold">{namaAtauEmail}</dd>
          </div>
          <div>
            <dt className="text-[11px] text-muted-on-dark">Periode</dt>
            <dd className="mt-0.5 font-semibold tabular-nums">
              {tanggalAwal} sampai {tanggalAkhir}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-muted-on-dark">Dibuat</dt>
            <dd className="mt-0.5 font-semibold tabular-nums">
              {tanggalDibuat}
            </dd>
          </div>
        </dl>
      </header>

      <section className="mt-5" aria-labelledby="ringkasan-laporan">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-1">
          <h2
            id="ringkasan-laporan"
            className="text-[16px] font-extrabold text-ink"
          >
            Ringkasan
          </h2>
          <p className="text-[12px] text-muted">30 hari Ramadan</p>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <div className="col-span-2 rounded-card bg-card p-4 shadow-card">
            <p className="text-[12px] leading-snug text-muted">
              {kotakRingkasan[0].label}
            </p>
            <p className="mt-1.5 text-[26px] font-extrabold leading-none tracking-[-0.02em] tabular-nums text-ink">
              {kotakRingkasan[0].nilai}
            </p>
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={ringkasan.hariWajib}
              aria-valuenow={ringkasan.hariLengkap}
              aria-label="Hari ibadah lengkap"
              className="mt-3 h-2 overflow-hidden rounded-full bg-line"
            >
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${persenLengkap}%` }}
              />
            </div>
          </div>
          {kotakRingkasan.slice(1).map((item) => (
            <div key={item.label} className="rounded-card bg-card p-4 shadow-card">
              <p className="text-[12px] leading-snug text-muted">
                {item.label}
              </p>
              <p className="mt-2 text-[20px] font-extrabold leading-tight tracking-[-0.01em] tabular-nums text-ink">
                {item.nilai}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section
        className="mt-5 rounded-card bg-card p-4 shadow-card"
        aria-labelledby="judul-rekap-harian"
      >
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div>
            <h2
              id="judul-rekap-harian"
              className="text-[16px] font-extrabold text-ink"
            >
              Rekap harian 30 hari
            </h2>
            <p className="mt-0.5 text-[12px] text-muted">
              Sholat, puasa, tarawih, dan tilawah tiap hari.
            </p>
          </div>
          <ul
            aria-label="Keterangan tabel"
            className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted"
          >
            <li className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="flex size-5 items-center justify-center rounded-full bg-partial text-[11px] font-bold text-primary"
              >
                ✓
              </span>
              Tercatat
            </li>
            <li className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="flex size-5 items-center justify-center rounded-full bg-bg text-[12px] font-bold text-muted"
              >
                –
              </span>
              Belum ada
            </li>
          </ul>
        </div>

        <div
          role="region"
          aria-label="Tabel rekap harian, geser ke samping"
          tabIndex={0}
          className="mt-3 overflow-x-auto rounded-row border border-line focus-visible:outline-primary"
        >
          <table className="w-full min-w-[800px] border-collapse text-left text-[12px]">
            <caption className="sr-only">
              Rekap harian 30 hari: sholat, puasa, tarawih, kondisi, dan tilawah
            </caption>
            <thead className="bg-primary-dark text-white">
              <tr>
                <th scope="col" className="px-3 py-3 text-[11px] font-bold">
                  Hari
                </th>
                <th scope="col" className="px-3 py-3 text-[11px] font-bold">
                  Tanggal
                </th>
                {SHOLAT.map(({ kunci, nama }) => (
                  <th
                    key={kunci}
                    scope="col"
                    className="px-3 py-3 text-center text-[11px] font-bold"
                  >
                    {nama}
                  </th>
                ))}
                <th
                  scope="col"
                  className="px-3 py-3 text-center text-[11px] font-bold"
                >
                  Puasa
                </th>
                <th
                  scope="col"
                  className="px-3 py-3 text-center text-[11px] font-bold"
                >
                  Tarawih
                </th>
                <th
                  scope="col"
                  className="px-3 py-3 text-center text-[11px] font-bold"
                >
                  Kondisi
                </th>
                <th
                  scope="col"
                  className="px-3 py-3 text-center text-[11px] font-bold"
                >
                  Tilawah
                </th>
              </tr>
            </thead>
            <tbody>
              {daftarTanggal.map((tanggal, indeks) => {
                const catatan = peta.get(tanggal)?.catatan;
                const label = labelTanggal(tanggal);
                return (
                  <tr
                    key={tanggal}
                    className={indeks % 2 === 0 ? "bg-card" : "bg-bg"}
                  >
                    <th
                      scope="row"
                      className="whitespace-nowrap px-3 py-2.5 font-semibold text-ink"
                    >
                      {label.hari}
                    </th>
                    <td className="whitespace-nowrap px-3 py-2.5 tabular-nums text-muted">
                      {label.angka} {label.bulan}
                    </td>
                    {SHOLAT.map(({ kunci }) => {
                      const sudah = catatan?.prayers[kunci] === true;
                      return (
                        <td
                          key={kunci}
                          className={`px-3 py-2.5 text-center text-[13px] ${
                            sudah
                              ? "font-bold text-primary"
                              : "text-muted"
                          }`}
                        >
                          {sudah ? "✓" : "–"}
                        </td>
                      );
                    })}
                    <td
                      className={`px-3 py-2.5 text-center text-[13px] ${
                        catatan?.fasting
                          ? "font-bold text-primary"
                          : "text-muted"
                      }`}
                    >
                      {catatan?.fasting ? "✓" : "–"}
                    </td>
                    <td
                      className={`px-3 py-2.5 text-center text-[13px] ${
                        catatan?.prayers.tarawih
                          ? "font-bold text-primary"
                          : "text-muted"
                      }`}
                    >
                      {catatan?.prayers.tarawih ? "✓" : "–"}
                    </td>
                    <td
                      className={`px-3 py-2.5 text-center text-[12px] ${
                        catatan?.condition
                          ? "font-semibold text-ink"
                          : "text-muted"
                      }`}
                    >
                      {catatan?.condition === "haid"
                        ? "Haid"
                        : catatan?.condition === "sakit"
                          ? "Sakit"
                          : "–"}
                    </td>
                    <td
                      className={`px-3 py-2.5 text-center tabular-nums ${
                        catatan ? "font-semibold text-ink" : "text-muted"
                      }`}
                    >
                      {catatan ? catatan.tilawah_pages : "–"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-muted md:hidden">
          Geser tabel untuk melihat semua kolom.
        </p>
      </section>

      <div className="mt-4 grid gap-4">
        <section
          className="rounded-card bg-card p-5 shadow-card"
          aria-labelledby="judul-catatan-harian"
        >
          <div className="flex items-baseline justify-between gap-3">
            <h2
              id="judul-catatan-harian"
              className="text-[16px] font-extrabold text-ink"
            >
              Catatan harian
            </h2>
            {catatanHarian.length > 0 && (
              <p className="text-[12px] text-muted">
                {catatanHarian.length} catatan
              </p>
            )}
          </div>

          {catatanHarian.length === 0 ? (
            <p className="mt-3 rounded-row bg-bg px-4 py-3 text-[13px] leading-relaxed text-muted">
              Belum ada catatan harian.{" "}
              <Link
                href="/hari-ini"
                className="font-semibold text-primary underline decoration-primary/30 underline-offset-4"
              >
                Tulis di Hari ini
              </Link>
              .
            </p>
          ) : (
            <ol className="mt-4 space-y-5 border-l border-dashed border-dash pl-5">
              {catatanHarian.map((item) => {
                const label = labelTanggal(item.tanggal);
                return (
                  <li key={item.tanggal} className="relative">
                    <span
                      aria-hidden="true"
                      className="absolute -left-[26px] top-1.5 size-2.5 rounded-full bg-amber ring-4 ring-amber-soft"
                    />
                    <p className="text-[12px] font-semibold text-muted">
                      {label.hari}, {label.angka} {label.bulan}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-[14px] leading-relaxed text-ink">
                      {item.catatan.note}
                    </p>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <section
          className="rounded-card bg-card p-5 shadow-card"
          aria-labelledby="judul-evaluasi"
        >
          <h2
            id="judul-evaluasi"
            className="text-[16px] font-extrabold leading-snug text-ink"
          >
            Catatan evaluasi untuk tahun depan
          </h2>
          <p className="mt-1 text-[12px] leading-relaxed text-muted">
            Ruang tulis untuk refleksi setelah Ramadan.
          </p>
          <div aria-hidden="true" className="mt-5 space-y-8 pb-1">
            <div className="h-px w-full bg-dash" />
            <div className="h-px w-full bg-dash" />
            <div className="h-px w-full bg-dash" />
          </div>
        </section>
      </div>

      <footer className="mt-8 border-t border-line px-1 pt-5 text-center text-[12px] text-muted">
        Dibuat dengan Tracker Ramadan
      </footer>
    </div>
  );
}
