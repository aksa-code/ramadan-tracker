"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRef, useState } from "react";
import {
  KONDISI,
  SHOLAT,
  TOTAL_IBADAH,
  adaAktivitas,
  jumlahSelesai,
  jumlahSholat,
  type CatatanHarian,
  type JenisKelamin,
  type KondisiHari,
  type KunciSholat,
} from "@/lib/ibadah";
import { TOTAL_HALAMAN } from "@/lib/quran";
import IkonStreak from "../ikon-streak";
import { simpanHariIni, simpanPengaturan } from "./actions";
import { KEBIASAAN, type KunciKebiasaan, type PengaturanPremium } from "@/lib/ibadah";
const WaktuSholat = dynamic(() => import("./waktu-sholat"), { ssr: false });

type StatusSimpan = "idle" | "saving" | "saved" | "error";

type Props = {
  awal: CatatanHarian;
  jenisKelamin: JenisKelamin | null;
  hariRamadan: number | null;
  label: { hari: string; angka: number; bulan: string };
  streakSebelum: number;
  puasaAwal: number;
  dalamRamadan: boolean;
  premium: boolean;
  pengaturan: PengaturanPremium | null;
  kebiasaanAwal: KunciKebiasaan[];
  totalTilawahAwal: number;
};

const OPSI_KONDISI: { nilai: KondisiHari | null; label: string }[] = [
  { nilai: null, label: "Sehat" },
  ...KONDISI.map((item) => ({ nilai: item.kunci, label: item.nama })),
];

const OPSI_KONDISI_LAKI: { nilai: KondisiHari | null; label: string }[] = [
  { nilai: null, label: "Sehat" },
  { nilai: "sakit", label: "Sakit" },
];

export default function HariIni({
  awal,
  jenisKelamin,
  hariRamadan,
  label,
  streakSebelum,
  puasaAwal,
  dalamRamadan,
  premium,
  pengaturan,
  kebiasaanAwal,
  totalTilawahAwal,
}: Props) {
  const [catatan, setCatatan] = useState(awal);
  const [status, setStatus] = useState<StatusSimpan>("idle");
  const [kebiasaan, setKebiasaan] = useState<KunciKebiasaan[]>(kebiasaanAwal);
  const [target, setTarget] = useState(pengaturan?.khatam_target_date ?? "");
  const [tampilAtur, setTampilAtur] = useState(false);

  const catatanRef = useRef(catatan);
  const urutan = useRef(0);
  const antrean = useRef<Promise<void>>(Promise.resolve());
  const timerCatatan = useRef<ReturnType<typeof setTimeout> | null>(null);

  const bolehHaid = jenisKelamin !== "laki";
  const opsiKondisi = bolehHaid ? OPSI_KONDISI : OPSI_KONDISI_LAKI;
  const haid = bolehHaid && catatan.condition === "haid";
  const sholat = jumlahSholat(catatan);
  const selesai = jumlahSelesai(catatan);
  const streak = dalamRamadan
    ? adaAktivitas(catatan) || haid
      ? streakSebelum + 1
      : streakSebelum
    : 0;
  const puasaTercatat = Math.min(
    30,
    Math.max(
      0,
      puasaAwal +
      (dalamRamadan && catatan.fasting !== awal.fasting
        ? catatan.fasting
          ? 1
          : -1
        : 0)
    )
  );
  const lynkUrl = process.env.NEXT_PUBLIC_LYNK_URL?.trim() || "";
  const totalTilawah = Math.max(
    0,
    totalTilawahAwal + catatan.tilawah_pages - awal.tilawah_pages
  );
  const sisaKhatam = Math.max(0, TOTAL_HALAMAN - totalTilawah);
  const hariSisa = target ? Math.max(1, Math.floor((Date.parse(target) - Date.parse(new Date().toISOString().slice(0, 10))) / 86400000) + 1) : 1;
  const perHari = sisaKhatam === 0 ? 0 : Math.ceil(sisaKhatam / hariSisa);

  function toggleKebiasaan(k: KunciKebiasaan) {
    const berikut = { ...catatanRef.current, extras: { ...catatanRef.current.extras, [k]: !catatanRef.current.extras[k] } };
    terapkan(berikut);
    simpanSekarang(berikut);
  }

  function toggleTarawih() {
    if (catatanRef.current.condition === "haid") return;
    const berikut: CatatanHarian = {
      ...catatanRef.current,
      prayers: {
        ...catatanRef.current.prayers,
        tarawih: !catatanRef.current.prayers.tarawih,
      },
    };
    terapkan(berikut);
    simpanSekarang(berikut);
  }

  async function ubahKebiasaanAktif(k: KunciKebiasaan) {
    const ada = kebiasaan.includes(k);
    const next = ada ? kebiasaan.filter((x) => x !== k) : [...kebiasaan, k];
    setKebiasaan(next);
    await simpanPengaturan({ khatam_target_date: target, khatam_total_pages: TOTAL_HALAMAN, kebiasaan: next });
  }

  async function simpanTarget() {
    await simpanPengaturan({ khatam_target_date: target, khatam_total_pages: TOTAL_HALAMAN, kebiasaan });
    setTampilAtur(false);
  }

  function terapkan(berikut: CatatanHarian) {
    catatanRef.current = berikut;
    setCatatan(berikut);
  }

  function simpan(berikut: CatatanHarian) {
    const id = ++urutan.current;
    setStatus("saving");

    antrean.current = antrean.current
      .then(async () => {
        const hasil = await simpanHariIni(berikut);
        if (id !== urutan.current) return;
        if (hasil.ok) {
          setStatus("saved");
        } else {
          setStatus("error");
        }
      })
      .catch(() => {
        if (id !== urutan.current) return;
        setStatus("error");
      });
  }

  function simpanSekarang(berikut: CatatanHarian) {
    if (timerCatatan.current) {
      clearTimeout(timerCatatan.current);
      timerCatatan.current = null;
    }
    simpan(berikut);
  }

  function cobaLagi() {
    simpanSekarang(catatanRef.current);
  }

  function ubahCatatan(nilai: string) {
    const berikut = { ...catatanRef.current, note: nilai };
    terapkan(berikut);

    if (timerCatatan.current) clearTimeout(timerCatatan.current);
    timerCatatan.current = setTimeout(() => {
      timerCatatan.current = null;
      simpan(catatanRef.current);
    }, 600);
  }

  function simpanCatatanSekarang() {
    if (!timerCatatan.current) return;
    clearTimeout(timerCatatan.current);
    timerCatatan.current = null;
    simpan(catatanRef.current);
  }

  function toggleSholat(kunci: KunciSholat) {
    if (catatanRef.current.condition === "haid") return;
    const berikut: CatatanHarian = {
      ...catatanRef.current,
      prayers: {
        ...catatanRef.current.prayers,
        [kunci]: !catatanRef.current.prayers[kunci],
      },
    };
    terapkan(berikut);
    simpanSekarang(berikut);
  }

  function togglePuasa() {
    if (catatanRef.current.condition === "haid") return;
    const berikut = {
      ...catatanRef.current,
      fasting: !catatanRef.current.fasting,
    };
    terapkan(berikut);
    simpanSekarang(berikut);
  }

  function pilihKondisi(kondisi: KondisiHari | null) {
    if (kondisi === "haid" && !bolehHaid) return;
    const berikut: CatatanHarian =
      kondisi === "haid"
        ? {
            ...catatanRef.current,
            condition: kondisi,
            prayers: {
              subuh: false,
              dzuhur: false,
              ashar: false,
              maghrib: false,
              isya: false,
              tarawih: false,
            },
            fasting: false,
          }
        : { ...catatanRef.current, condition: kondisi };
    terapkan(berikut);
    simpanSekarang(berikut);
  }

  function ubahTilawah(selisih: number) {
    if (catatanRef.current.condition === "haid") return;
    const halaman = Math.min(
      9999,
      Math.max(0, catatanRef.current.tilawah_pages + selisih)
    );
    if (halaman === catatanRef.current.tilawah_pages) return;

    const berikut = { ...catatanRef.current, tilawah_pages: halaman };
    terapkan(berikut);
    simpanSekarang(berikut);
  }

  return (
    <div className="lg:grid lg:grid-cols-[360px_1fr] lg:items-start lg:gap-6 lg:pt-6 xl:grid-cols-[380px_1fr]">
      <div className="lg:sticky lg:top-[88px] lg:space-y-4">
        <header className="rounded-b-[32px] bg-primary-dark px-5 pb-6 pt-6 text-white lg:rounded-[32px]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[12px] text-muted-on-dark">
                {label.hari}, {label.angka} {label.bulan}
              </p>
              <h1 className="mt-1 text-[22px] font-extrabold leading-tight tracking-[-0.02em]">
                {hariRamadan
                  ? `Hari ke-${hariRamadan} Ramadan`
                  : "Jejak Ramadan"}
              </h1>
              {(!dalamRamadan || status !== "idle") && (
                <p aria-live="polite" className="mt-1.5 text-[12px] leading-snug text-muted-on-dark">
                  {status === "saving" ? "Menyimpan..." : status === "saved" ? "Tersimpan" : status === "error" ? (
                    <>
                      <span>Gagal menyimpan. </span>
                      <button type="button" onClick={cobaLagi} className="font-semibold underline decoration-white/40 underline-offset-2">Coba lagi</button>
                    </>
                  ) : !dalamRamadan ? "Di luar Ramadan · tidak masuk rekap" : ""}
                </p>
              )}
            </div>
            <div
              role="img"
              aria-label={`${streak} hari berturut-turut`}
              className="flex shrink-0 items-center gap-2 rounded-2xl bg-amber px-3.5 py-2 text-ink shadow-row"
            >
              <IkonStreak streak={streak} className="size-5 shrink-0" />
              <div className="text-left">
                <p aria-hidden="true" className="text-[15px] font-extrabold leading-none tabular-nums">
                  {streak} hari
                </p>
                <p aria-hidden="true" className="mt-0.5 text-[10px] font-bold leading-none opacity-80">
                  beruntun
                </p>
              </div>
            </div>
          </div>

          <div
            role="img"
            aria-label={`${selesai} dari ${TOTAL_IBADAH} ibadah selesai`}
            className="relative mx-auto mt-5 w-full max-w-[220px]"
          >
            <svg viewBox="0 0 160 96" aria-hidden="true" className="w-full">
              <path
                d="M 18 80 A 62 62 0 0 1 142 80"
                fill="none"
                stroke="var(--color-arc-track)"
                strokeWidth="10"
                strokeLinecap="round"
                pathLength={100}
              />
              {selesai > 0 && (
                <path
                  d="M 18 80 A 62 62 0 0 1 142 80"
                  fill="none"
                  stroke="var(--color-amber)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  pathLength={100}
                  strokeDasharray={`${(selesai / TOTAL_IBADAH) * 100} 100`}
                  style={{ transition: "stroke-dasharray 300ms ease" }}
                />
              )}
            </svg>
            <div className="absolute inset-x-0 bottom-1 text-center">
              <p className="text-[28px] font-extrabold leading-none tabular-nums">
                {selesai}
                <span className="text-[16px] font-bold text-muted-on-dark">
                  /{TOTAL_IBADAH}
                </span>
              </p>
              <p className="mt-1 text-[11px] text-muted-on-dark">
                ibadah selesai
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/15 pt-4">
            <div>
              <p className="text-[11px] text-muted-on-dark">Sholat</p>
              <p className="mt-0.5 text-[18px] font-extrabold tabular-nums">
                {sholat}
                <span className="text-[13px] font-semibold text-muted-on-dark">
                  /5
                </span>
              </p>
            </div>
            <div>
              <p className="text-[11px] text-muted-on-dark">Tilawah</p>
              <p className="mt-0.5 text-[18px] font-extrabold tabular-nums">
                {catatan.tilawah_pages}
                <span className="text-[13px] font-semibold text-muted-on-dark">
                  {" "}
                  halaman
                </span>
              </p>
            </div>
          </div>
        </header>
        {!premium && (
          <div className="hidden space-y-3 lg:block">
            <div className="grid grid-cols-2 gap-3">
              <section className="flex min-w-0 flex-col rounded-card bg-primary-dark p-4 shadow-card">
                <span className="self-start rounded-full bg-amber px-2 py-0.5 text-[10px] font-bold text-ink">Premium</span>
                <h2 className="mt-1 text-[15px] font-extrabold leading-snug text-white">Target khatam</h2>
                <p className="mt-1 flex-1 text-[12px] leading-snug text-muted-on-dark">Atur target khatam dan kebutuhan halaman per hari.</p>
                {lynkUrl && <a href={lynkUrl} target="_blank" rel="noopener noreferrer" className="tekan mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-amber px-3 text-[13px] font-bold text-ink">Buka Premium</a>}
              </section>
              <section className="flex min-w-0 flex-col rounded-card bg-primary-dark p-4 shadow-card">
                <span className="self-start rounded-full bg-amber px-2 py-0.5 text-[10px] font-bold text-ink">Premium</span>
                <h2 className="mt-1 text-[15px] font-extrabold leading-snug text-white">Kebiasaan tambahan</h2>
                <p className="mt-1 flex-1 text-[12px] leading-snug text-muted-on-dark">Catat tahajud, dhuha, dzikir, dan sedekah.</p>
                {lynkUrl && <a href={lynkUrl} target="_blank" rel="noopener noreferrer" className="tekan mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-amber px-3 text-[13px] font-bold text-ink">Buka Premium</a>}
              </section>
            </div>
            <Link href="/klaim" className="inline-flex min-h-11 items-center text-[13px] font-semibold text-muted underline decoration-line underline-offset-4 transition-colors hover:text-ink">
              Sudah beli? Klaim akses
            </Link>
          </div>
        )}
      </div>

      <div className="space-y-4 px-5 pt-4 lg:px-0 lg:pt-0">
        <WaktuSholat />

        <section className="rounded-card bg-card p-5 shadow-card">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-[16px] font-extrabold">Puasa</h2>
              <p className="mt-1 text-[12px] text-muted">
                {haid
                  ? "Tidak wajib saat haid"
                  : catatan.fasting
                    ? "Sudah dicatat"
                    : "Belum dicatat"}
              </p>
              <p className="mt-0.5 text-[12px] text-muted">
                {puasaTercatat}/30 hari Ramadan
              </p>
            </div>
            <button
              type="button"
              aria-pressed={catatan.fasting}
              aria-label={
                haid
                  ? "Puasa tidak wajib saat haid"
                  : catatan.fasting
                    ? "Batalkan tanda puasa hari ini"
                    : "Tandai puasa hari ini"
              }
              onClick={togglePuasa}
              disabled={haid}
              className={`tekan flex size-11 shrink-0 items-center justify-center rounded-full border-2 disabled:cursor-not-allowed disabled:border-control disabled:bg-bg disabled:text-control ${catatan.fasting
                ? "border-primary bg-primary text-white"
                : "border-control bg-card text-transparent hover:border-primary"
                }`}
            >
              <CheckIcon className="size-5" />
            </button>
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={30}
            aria-valuenow={puasaTercatat}
            aria-label="Progres puasa Ramadan"
            className="mt-4 h-2 overflow-hidden rounded-full bg-line"
          >
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-300"
              style={{ width: `${(puasaTercatat / 30) * 100}%` }}
            />
          </div>
        </section>

        <section className="rounded-card bg-card p-5 shadow-card">
          <h2 className="text-[16px] font-extrabold">Kondisi hari ini</h2>
          <p className="mt-1 text-[12px] text-muted">
            {bolehHaid
              ? "Pilih Haid atau Sakit kalau hari ini sedang berhalangan."
              : "Pilih Sakit kalau hari ini sedang berhalangan."}
          </p>
          <div
            role="group"
            aria-label="Kondisi hari ini"
            className={`mt-3 grid gap-2 ${bolehHaid ? "grid-cols-3" : "grid-cols-2"}`}
          >
            {opsiKondisi.map((opsi) => {
              const aktif = catatan.condition === opsi.nilai;
              return (
                <button
                  key={opsi.label}
                  type="button"
                  aria-pressed={aktif}
                  onClick={() => pilihKondisi(opsi.nilai)}
                  className={`tekan min-h-11 rounded-full border px-3 text-[13px] font-semibold focus-visible:outline-primary ${
                    aktif
                      ? "border-primary bg-partial text-[#0b3b24]"
                      : "border-control bg-card text-muted hover:border-primary"
                  }`}
                >
                  {opsi.label}
                </button>
              );
            })}
          </div>
          {catatan.condition === "haid" && (
            <p className="mt-3 text-[12px] leading-relaxed text-muted">
              Haid: sholat, puasa, dan tarawih tidak wajib, streak tetap berjalan.
            </p>
          )}
          {catatan.condition === "sakit" && (
            <p className="mt-3 text-[12px] leading-relaxed text-muted">
              Sakit: catat ibadah yang masih mampu dilakukan.
            </p>
          )}
        </section>

        <section className="rounded-card bg-card p-5 shadow-card">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-[16px] font-extrabold">Tarawih</h2>
              <p className="mt-1 text-[12px] text-muted">
                {haid
                  ? "Tidak wajib saat haid"
                  : catatan.prayers.tarawih
                    ? "Sudah dicatat"
                    : "Belum dicatat"}
              </p>
            </div>
            <button
              type="button"
              aria-pressed={catatan.prayers.tarawih}
              aria-label={
                catatan.prayers.tarawih
                  ? "Batalkan tanda tarawih hari ini"
                  : "Tandai tarawih hari ini"
              }
              onClick={toggleTarawih}
              disabled={haid}
              className={`tekan flex size-11 shrink-0 items-center justify-center rounded-full border-2 disabled:cursor-not-allowed disabled:border-control disabled:bg-bg disabled:text-control ${
                catatan.prayers.tarawih
                  ? "border-primary bg-primary text-white"
                  : "border-control bg-card text-transparent enabled:hover:border-primary"
              }`}
            >
              <CheckIcon className="size-5" />
            </button>
          </div>
        </section>

        <Link
          href="/zikir"
          className="tekan flex items-center justify-between gap-4 rounded-card bg-card p-5 shadow-card hover:bg-bg"
        >
          <span className="min-w-0">
            <span className="block text-[16px] font-extrabold">
              Zikir pagi &amp; petang
            </span>
            <span className="mt-1 block text-[12px] text-muted">
              Baca bacaan lengkap dan tandai zikir hari ini.
            </span>
          </span>
          <span
            aria-hidden="true"
            className="shrink-0 rounded-full bg-primary px-4 py-2 text-[13px] font-bold text-white"
          >
            Buka
          </span>
        </Link>

        <section className="rounded-card bg-card p-5 shadow-card">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-[16px] font-extrabold">Sholat</h2>
            <p className="text-[12px] font-semibold tabular-nums text-muted">
              {haid ? "Tidak wajib" : `${sholat}/5`}
            </p>
          </div>

          <ol className="mt-2">
            {SHOLAT.map(({ kunci, nama }) => {
              const sudah = catatan.prayers[kunci];

              return (
                <li key={kunci} className="flex items-stretch gap-3">
                  <span
                    aria-hidden="true"
                    className="relative flex w-3 shrink-0 justify-center"
                  >
                    <span className="absolute inset-y-0 border-l border-dashed border-dash" />
                    <span
                      className={`relative mt-4 size-3 rounded-full ${sudah
                        ? "bg-amber ring-4 ring-amber-soft"
                        : "border border-dash bg-card"
                        }`}
                    />
                  </span>
                  <button
                    type="button"
                    aria-pressed={sudah}
                    onClick={() => toggleSholat(kunci)}
                    disabled={haid}
                    className="tekan flex min-h-[50px] flex-1 items-center justify-between gap-3 rounded-row px-2 text-left enabled:hover:bg-bg disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span className="min-w-0">
                      <span className="block text-[15px] font-semibold">
                        {nama}
                      </span>
                      <span className="block text-[12px] text-muted">
                        {haid
                          ? "Tidak wajib saat haid"
                          : sudah
                            ? "Sudah dicatat"
                            : "Belum dicatat"}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className={`flex size-7 shrink-0 items-center justify-center rounded-full transition-transform duration-150 ${sudah
                        ? "scale-100 bg-primary text-white"
                        : "scale-90 border border-control text-transparent"
                        }`}
                    >
                      <CheckIcon className="size-4" />
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="rounded-card bg-card p-5 shadow-card">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-[16px] font-extrabold">Tilawah</h2>
              <p className="mt-1 text-[12px] text-muted">
                {haid ? "Tidak wajib saat haid" : "Halaman hari ini"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => ubahTilawah(-1)}
                disabled={haid || catatan.tilawah_pages <= 0}
                aria-label="Kurangi halaman tilawah"
                className="tekan flex size-11 items-center justify-center rounded-full border border-primary text-[22px] font-semibold text-primary enabled:hover:bg-partial disabled:border-control disabled:text-control"
              >
                −
              </button>
              <span className="min-w-8 text-center text-[22px] font-extrabold tabular-nums">
                {catatan.tilawah_pages}
              </span>
              <button
                type="button"
                onClick={() => ubahTilawah(1)}
                disabled={haid || catatan.tilawah_pages >= 9999}
                aria-label="Tambah halaman tilawah"
                className="tekan flex size-11 items-center justify-center rounded-full border border-primary text-[22px] font-semibold text-primary enabled:hover:bg-partial disabled:border-control disabled:text-control"
              >
                +
              </button>
            </div>
          </div>
        </section>

        {premium ? (
          <>
            <section className="rounded-card bg-card p-5 shadow-card">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-[16px] font-extrabold">Target khatam</h2>
              </div>
              {pengaturan ? (
                <div className="mt-3">
                  <p className="text-[13px] text-muted">Terkumpul <span className="font-semibold text-ink">{totalTilawah}</span> / {TOTAL_HALAMAN} halaman</p>
                  <p className="mt-1 text-[15px] font-extrabold text-ink">Perlu {perHari} halaman/hari</p>
                  <p className="mt-1 text-[12px] text-muted">Sisa {sisaKhatam} halaman · target {target || "-"}</p>
                  <button type="button" onClick={() => setTampilAtur((v) => !v)} className="mt-3 text-[13px] font-semibold text-primary underline decoration-primary/30 underline-offset-4">
                    {tampilAtur ? "Tutup" : "Atur target"}
                  </button>
                  {tampilAtur && (
                    <div className="mt-3 space-y-3">
                      <div>
                        <label htmlFor="target-tgl" className="text-[13px] font-semibold text-muted">Tanggal target</label>
                        <input id="target-tgl" type="date" value={target} onChange={(e) => setTarget(e.target.value)} className="mt-2 min-h-12 w-full rounded-row border border-control bg-card px-3 text-[16px] text-ink" />
                      </div>
                      <p className="text-[12px] leading-relaxed text-muted">
                        Total halaman mengikuti mushaf Madani: {TOTAL_HALAMAN} halaman.
                      </p>
                      <button type="button" onClick={simpanTarget} className="tekan inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-5 text-[15px] font-bold text-white">Simpan target</button>
                    </div>
                  )}
                </div>
              ) : null}
            </section>

            <section className="rounded-card bg-card p-5 shadow-card">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-[16px] font-extrabold">Kebiasaan tambahan</h2>
              </div>
              <div className="mt-3">
                <p className="text-[12px] text-muted">Pilih kebiasaan yang ingin dicatat.</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {KEBIASAAN.map((k) => {
                    const aktif = kebiasaan.includes(k.kunci);
                    return (
                      <button key={k.kunci} type="button" aria-pressed={aktif} onClick={() => ubahKebiasaanAktif(k.kunci)}
                        className={`tekan min-h-10 rounded-full border px-3 text-[13px] font-semibold ${aktif ? "border-primary bg-partial text-[#0b3b24]" : "border-control bg-card text-muted"}`}>
                        {k.nama}
                      </button>
                    );
                  })}
                </div>
                {kebiasaan.length > 0 && (
                  <ul className="mt-4">
                    {kebiasaan.map((k) => {
                      const item = KEBIASAAN.find((x) => x.kunci === k);
                      if (!item) return null;
                      const sudah = catatan.extras[k] === true;
                      return (
                        <li key={k} className="flex items-stretch gap-3">
                          <span aria-hidden="true" className="relative flex w-3 shrink-0 justify-center">
                            <span className="absolute inset-y-0 border-l border-dashed border-dash" />
                            <span className={`relative mt-4 size-3 rounded-full ${sudah ? "bg-amber ring-4 ring-amber-soft" : "border border-dash bg-card"}`} />
                          </span>
                          <button type="button" aria-pressed={sudah} onClick={() => toggleKebiasaan(k)} className="tekan flex min-h-[50px] flex-1 items-center justify-between gap-3 rounded-row px-2 py-2 text-left hover:bg-bg">
                            <span className="min-w-0">
                              <span className="flex flex-wrap items-baseline gap-x-2">
                                <span className="text-[15px] font-semibold">{item.nama}</span>
                                <span className="text-[12px] text-muted">{sudah ? "Sudah dicatat" : "Belum dicatat"}</span>
                              </span>
                              <span className="mt-0.5 block text-[12px] leading-snug text-muted">{item.keterangan}</span>
                            </span>
                            <span aria-hidden="true" className={`flex size-7 shrink-0 items-center justify-center rounded-full ${sudah ? "bg-primary text-white" : "border border-control text-transparent"}`}>
                              <CheckIcon className="size-4" />
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </section>
          </>
        ) : (
          <div className="space-y-2 lg:hidden">
            <div className="grid grid-cols-2 gap-3">
              <section className="flex min-w-0 flex-col rounded-card bg-primary-dark p-4 shadow-card">
                <span className="self-start rounded-full bg-amber px-2 py-0.5 text-[10px] font-bold text-ink">Premium</span>
                <h2 className="mt-1 text-[15px] font-extrabold leading-snug text-white">Target khatam</h2>
                <p className="mt-1 flex-1 text-[12px] leading-snug text-muted-on-dark">Atur target khatam dan kebutuhan halaman per hari.</p>
                {lynkUrl && <a href={lynkUrl} target="_blank" rel="noopener noreferrer" className="tekan mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-amber px-3 text-[13px] font-bold text-ink">Buka Premium</a>}
              </section>
              <section className="flex min-w-0 flex-col rounded-card bg-primary-dark p-4 shadow-card">
                <span className="self-start rounded-full bg-amber px-2 py-0.5 text-[10px] font-bold text-ink">Premium</span>
                <h2 className="mt-1 text-[15px] font-extrabold leading-snug text-white">Kebiasaan tambahan</h2>
                <p className="mt-1 flex-1 text-[12px] leading-snug text-muted-on-dark">Catat tahajud, dhuha, dzikir, dan sedekah.</p>
                {lynkUrl && <a href={lynkUrl} target="_blank" rel="noopener noreferrer" className="tekan mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-amber px-3 text-[13px] font-bold text-ink">Buka Premium</a>}
              </section>
            </div>
            <Link href="/klaim" className="inline-flex min-h-11 items-center text-[13px] font-semibold text-muted underline decoration-line underline-offset-4 transition-colors hover:text-ink">
              Sudah beli? Klaim akses
            </Link>
          </div>
        )}

        <section className="rounded-card bg-card p-5 shadow-card">
          <label
            htmlFor="catatan"
            className="text-[13px] font-semibold text-muted"
          >
            Catatan
          </label>
          <textarea
            id="catatan"
            value={catatan.note}
            onChange={(event) => ubahCatatan(event.target.value)}
            onBlur={simpanCatatanSekarang}
            maxLength={2000}
            rows={4}
            placeholder="Hal yang kamu syukuri, doa, atau rencana besok."
            className="mt-2 min-h-28 w-full resize-none rounded-row border border-control bg-card px-3 py-3 text-[15px] leading-relaxed text-ink placeholder:text-muted"
          />
        </section>

        <div className="min-h-5" aria-hidden="true" />
      </div>
    </div>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M4 10.5 8 14.5 16 5.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
