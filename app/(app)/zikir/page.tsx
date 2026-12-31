import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { tanggalHariIni } from "@/lib/tanggal";
import {
  KUNCI_ZIKIR,
  SUMBER_ZIKIR,
  ZIKIR,
  pilihWaktuZikir,
} from "@/lib/zikir";
import PenandaZikir from "./penanda";

export const metadata: Metadata = { title: "Zikir" };
export const instant = false;

function objek(nilai: unknown): Record<string, unknown> {
  return typeof nilai === "object" && nilai !== null && !Array.isArray(nilai)
    ? (nilai as Record<string, unknown>)
    : {};
}

export default async function ZikirPage({
  searchParams,
}: {
  searchParams: Promise<{ waktu?: string | string[] }>;
}) {
  await connection();
  const supabase = await createClient();
  const {
    data,
  } = await supabase.auth.getClaims();
  const user = data?.claims;

  if (!user) redirect("/login");

  const { waktu: waktuDiminta } = await searchParams;
  const waktu = pilihWaktuZikir(waktuDiminta);
  const hariIni = tanggalHariIni();

  const [profilRes, logRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("is_premium")
      .eq("id", user.sub)
      .maybeSingle(),
    supabase
      .from("daily_logs")
      .select("extras")
      .eq("user_id", user.sub)
      .eq("log_date", hariIni)
      .maybeSingle(),
  ]);

  if (profilRes.error) {
    console.error("Gagal memuat status akses:", profilRes.error.code);
  }
  if (logRes.error) {
    console.error("Gagal memuat zikir hari ini:", logRes.error.code);
  }

  const premium = !profilRes.error && profilRes.data?.is_premium === true;
  const sudahDitandai = objek(logRes.data?.extras)[KUNCI_ZIKIR[waktu]] === true;
  const daftar = ZIKIR[waktu];
  const labelWaktu = waktu === "pagi" ? "pagi" : "petang";
  const keteranganWaktu =
    waktu === "pagi"
      ? "Bacaan pagi setelah shalat Subuh."
      : "Bacaan petang setelah shalat Ashar.";

  return (
    <div className="lg:grid lg:grid-cols-[360px_1fr] lg:items-start lg:gap-6 lg:pt-6 xl:grid-cols-[380px_1fr]">
      <div className="lg:sticky lg:top-[88px] lg:space-y-4">
        <header className="rounded-b-[32px] bg-primary-dark px-5 pb-6 pt-6 text-white lg:rounded-[32px]">
          <p className="text-[12px] text-muted-on-dark">Zikir</p>
          <h1 className="mt-1 text-[30px] font-extrabold leading-tight tracking-[-0.02em]">
            Zikir {labelWaktu}
          </h1>
          <p className="mt-1 text-[12px] leading-relaxed text-muted-on-dark">
            {keteranganWaktu} {daftar.length} bacaan.
          </p>

          <nav
            aria-label="Pilih waktu zikir"
            className="mt-5 grid grid-cols-2 gap-2"
          >
            {(["pagi", "petang"] as const).map((pilihan) => {
              const aktif = pilihan === waktu;
              return (
                <Link
                  key={pilihan}
                  href={`/zikir?waktu=${pilihan}`}
                  aria-current={aktif ? "page" : undefined}
                  className={`tekan flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-[13px] font-bold ${
                    aktif
                      ? "bg-white text-primary-dark"
                      : "bg-white/10 text-white hover:bg-white/20 focus-visible:outline-white"
                  }`}
                >
                  {pilihan === "pagi" ? "Pagi" : "Petang"}
                  <span
                    className={
                      aktif ? "text-muted" : "text-muted-on-dark"
                    }
                  >
                    {ZIKIR[pilihan].length}
                  </span>
                </Link>
              );
            })}
          </nav>
        </header>

        <div className="mx-5 mt-4 lg:mx-0 lg:mt-0">
          {premium ? (
            <PenandaZikir
              key={waktu}
              waktu={waktu}
              awalDitandai={sudahDitandai}
            />
          ) : (
            <section className="rounded-card bg-card p-5 shadow-card">
              <h2 className="text-[16px] font-extrabold">Penanda zikir</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-muted">
                Penanda zikir harian tersedia untuk akun Premium.
              </p>
              <Link
                href="/klaim"
                className="tekan mt-4 inline-flex min-h-11 items-center justify-center rounded-full border border-primary bg-card px-4 text-[13px] font-semibold text-primary hover:bg-partial focus-visible:outline-primary"
              >
                Lihat akses
              </Link>
            </section>
          )}
        </div>
      </div>

      <div className="space-y-4 px-5 pt-4 lg:px-0 lg:pt-0">
        {daftar.map((butir, indeks) => {
          const nomor = indeks + 1;
          return (
            <article
              key={butir.id}
              className="rounded-card bg-card p-5 shadow-card"
            >
              <header className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[12px] text-muted">
                    Zikir {nomor} dari {daftar.length}
                  </p>
                  <h2 className="mt-0.5 text-[17px] font-extrabold leading-snug">
                    {butir.nama ?? `Bacaan ${nomor}`}
                  </h2>
                </div>
                <span className="shrink-0 rounded-full bg-primary px-2.5 py-1 text-[12px] font-bold text-white">
                  {butir.jumlah}
                </span>
              </header>

              {butir.catatan ? (
                <p className="mt-3 inline-flex rounded-full bg-amber-soft px-2.5 py-1 text-[12px] font-semibold text-ink">
                  {butir.catatan}
                </p>
              ) : null}

              <div className="mt-4 space-y-5">
                {butir.teks.map((teks, indeksTeks) => (
                  <div
                    key={`${butir.id}-${indeksTeks}`}
                    className={
                      indeksTeks > 0
                        ? "border-t border-line pt-5"
                        : undefined
                    }
                  >
                    {teks.nama ? (
                      <h3 className="mb-2 text-[14px] font-extrabold text-primary-dark">
                        {teks.nama}
                      </h3>
                    ) : null}
                    <p
                      lang="ar"
                      dir="rtl"
                      className="font-arabic text-right text-[26px] leading-[2] text-ink"
                    >
                      {teks.arab}
                    </p>
                    {teks.latin ? (
                      <p className="mt-2 text-[13px] leading-relaxed text-muted">
                        {teks.latin}
                      </p>
                    ) : null}
                    <p className="mt-2 text-[14px] leading-relaxed text-muted">
                      {teks.arti}
                    </p>
                  </div>
                ))}
              </div>
            </article>
          );
        })}

        <p className="px-1 pb-2 text-[12px] leading-relaxed text-muted">
          Sumber bacaan:{" "}
          <a
            href={SUMBER_ZIKIR[waktu]}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-primary underline underline-offset-4"
          >
            Rumaysho.com
          </a>
          .
        </p>
      </div>
    </div>
  );
}
