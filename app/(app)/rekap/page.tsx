import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  KEBIASAAN,
  SHOLAT,
  adaAktivitas,
  jumlahSelesai,
  jumlahSholat,
  normalisasiCatatan,
  normalisasiKebiasaan,
  normalisasiPengaturan,
} from "@/lib/ibadah";
import {
  LABEL_RAMADAN,
  daftarTanggalRamadan,
  geserTanggal,
  hitungStreak,
  labelTanggal,
  tanggalHariIni,
} from "@/lib/tanggal";

export const metadata: Metadata = { title: "Rekap" };
export const instant = false;

type StatusHari = "penuh" | "sebagian" | "terlewat" | "mendatang" | "hari-ini";

const KELAS_SEL: Record<StatusHari, string> = {
  penuh: "bg-primary text-white",
  sebagian: "bg-partial text-[#0b3b24]",
  terlewat: "bg-missed text-muted",
  mendatang: "border border-dashed border-dash text-muted",
  "hari-ini":
    "bg-amber text-ink font-extrabold outline outline-2 outline-offset-2 outline-primary-dark",
};

const KETERANGAN_SEL: Record<StatusHari, string> = {
  penuh: "semua ibadah tercatat",
  sebagian: "sebagian tercatat",
  terlewat: "terlewat",
  mendatang: "belum tiba",
  "hari-ini": "hari ini",
};

export default async function RekapPage() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const hariIni = tanggalHariIni();
  const daftarTanggal = daftarTanggalRamadan();
  const tanggalAwal = daftarTanggal[0];
  const tanggalAkhir = daftarTanggal[daftarTanggal.length - 1];

  const [logRes, profilRes] = await Promise.all([
    supabase
      .from("daily_logs")
      .select("log_date,prayers,fasting,tilawah_pages,note")
      .eq("user_id", user.id)
      .gte("log_date", tanggalAwal)
      .lte("log_date", tanggalAkhir),
    supabase
      .from("profiles")
      .select("is_premium")
      .eq("id", user.id)
      .maybeSingle(),
  ]);

  const logs = (logRes.error ? [] : (logRes.data ?? [])).map((baris) => ({
    tanggal: baris.log_date as string,
    catatan: normalisasiCatatan(baris),
  }));
  const peta = new Map(logs.map((item) => [item.tanggal, item.catatan]));
  const aktif = logs.filter((item) => adaAktivitas(item.catatan));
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

  const catatanHariIni = peta.get(hariIni);
  const tanggalAktif = aktif.map((item) => item.tanggal);
  const streak =
    catatanHariIni && adaAktivitas(catatanHariIni)
      ? hitungStreak(tanggalAktif, hariIni)
      : hitungStreak(tanggalAktif, geserTanggal(hariIni, -1));

  const premium = !profilRes.error && profilRes.data?.is_premium === true;
  const lynkUrl = process.env.NEXT_PUBLIC_LYNK_URL?.trim() || "";

  let kebiasaanRingkas: { nama: string; jumlah: number }[] = [];
  let khatam: { target: string; total: number; terkumpul: number; sisa: number; perHari: number } | null = null;
  if (premium) {
    const [setRes, allRes] = await Promise.all([
      supabase
        .from("user_settings")
        .select("khatam_target_date,khatam_total_pages,kebiasaan")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("daily_logs")
        .select("tilawah_pages,extras")
        .eq("user_id", user.id),
    ]);
    const allRows = allRes.error
      ? (await supabase.from("daily_logs").select("tilawah_pages").eq("user_id", user.id)).data ?? []
      : (allRes.data ?? []);
    const pengaturan = normalisasiPengaturan(setRes.error ? {} : (setRes.data ?? {}), tanggalAkhir);
    const kebiasaan = setRes.error ? [] : normalisasiKebiasaan(setRes.data?.kebiasaan);
    const semua = (allRows as { tilawah_pages?: unknown; extras?: unknown }[]).map((r) => ({
      halaman: typeof r.tilawah_pages === "number" ? Math.max(0, Math.trunc(r.tilawah_pages)) : 0,
      extras: (typeof r.extras === "object" && r.extras !== null ? (r.extras as Record<string, unknown>) : {}),
    }));
    const terkumpul = semua.reduce((t, r) => t + r.halaman, 0);
    const sisa = Math.max(0, pengaturan.khatam_total_pages - terkumpul);
    const hariTersisa = Math.max(1, Math.floor((Date.parse(pengaturan.khatam_target_date) - Date.parse(hariIni)) / 86400000) + 1);
    khatam = { target: pengaturan.khatam_target_date, total: pengaturan.khatam_total_pages, terkumpul, sisa, perHari: sisa === 0 ? 0 : Math.ceil(sisa / hariTersisa) };
    kebiasaanRingkas = kebiasaan.map((k) => {
      const nama = KEBIASAAN.find((x) => x.kunci === k)?.nama ?? k;
      const jumlah = semua.filter((r) => r.extras[k] === true).length;
      return { nama, jumlah };
    });
  }

  const statistik = premium
    ? (() => {
        const konsistensi = SHOLAT.map((s) => {
          const tercatat = daftarTanggal.filter(
            (t) => peta.get(t)?.prayers[s.kunci]
          ).length;
          return {
            nama: s.nama,
            persen: Math.round((tercatat / daftarTanggal.length) * 100),
          };
        });

        const tren: { label: string; halaman: number }[] = [];
        for (let i = 0; i < daftarTanggal.length; i += 7) {
          const pekan = daftarTanggal.slice(i, i + 7);
          tren.push({
            label: `Minggu ${tren.length + 1}`,
            halaman: pekan.reduce(
              (total, t) => total + (peta.get(t)?.tilawah_pages ?? 0),
              0
            ),
          });
        }

        let terbaik: { tanggal: string; sholat: number; halaman: number } | null =
          null;
        for (const t of daftarTanggal) {
          const c = peta.get(t);
          if (!c || !adaAktivitas(c)) continue;
          const kandidat = {
            tanggal: t,
            sholat: jumlahSholat(c),
            halaman: c.tilawah_pages,
          };
          if (
            !terbaik ||
            kandidat.sholat > terbaik.sholat ||
            (kandidat.sholat === terbaik.sholat &&
              kandidat.halaman > terbaik.halaman)
          ) {
            terbaik = kandidat;
          }
        }

        return { konsistensi, tren, terbaik };
      })()
    : null;

  function statusHari(tanggal: string): StatusHari {
    if (tanggal === hariIni) return "hari-ini";
    if (tanggal > hariIni) return "mendatang";

    const catatan = peta.get(tanggal);
    if (!catatan || !adaAktivitas(catatan)) return "terlewat";

    return jumlahSelesai(catatan) >= 7 ? "penuh" : "sebagian";
  }

  return (
    <div>
      <header className="rounded-b-[32px] bg-primary-dark px-5 pb-8 pt-6 text-white">
        <p className="text-[13px] text-muted-on-dark">{LABEL_RAMADAN}</p>
        <div className="mt-1 flex items-end justify-between gap-3">
          <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.02em]">
            Rekap 30 hari
          </h1>
          <div
            role="img"
            aria-label={`${streak} hari berturut-turut`}
            className="flex shrink-0 flex-col items-center rounded-full bg-amber px-3 py-2 text-ink"
          >
            <span
              aria-hidden="true"
              className="text-[16px] font-extrabold leading-none tabular-nums"
            >
              {streak}
            </span>
            <span
              aria-hidden="true"
              className="mt-0.5 text-[10px] font-semibold leading-none"
            >
              beruntun
            </span>
          </div>
        </div>
      </header>

      <div className="space-y-4 px-5 pt-4 md:grid md:grid-cols-2 md:items-start md:gap-4 md:space-y-0">
        {hariTercatat === 0 ? (
          <section className="rounded-card bg-card p-5 shadow-card md:col-span-2">
            <h2 className="text-[16px] font-extrabold">Belum ada catatan</h2>
            <p className="mt-1 text-[13px] text-muted">
              Mulai dari halaman Hari ini. Satu ibadah hari ini sudah cukup
              untuk mengisi kalender.
            </p>
            <Link
              href="/hari-ini"
              className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-4 text-[14px] font-bold text-white transition-colors hover:bg-primary-dark"
            >
              Catat hari ini
            </Link>
          </section>
        ) : (
          <>
            <section className="rounded-card bg-card p-5 shadow-card">
              <h2 className="text-[16px] font-extrabold">Ringkasan</h2>
              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-5">
                <div>
                  <dt className="text-[12px] text-muted">Hari tercatat</dt>
                  <dd className="mt-1 text-[22px] font-extrabold leading-none tabular-nums">
                    {hariTercatat}
                    <span className="text-[13px] font-semibold text-muted">
                      /30
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] text-muted">Sholat</dt>
                  <dd className="mt-1 text-[22px] font-extrabold leading-none tabular-nums">
                    {totalSholat}
                    <span className="text-[13px] font-semibold text-muted">
                      /150
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] text-muted">Puasa</dt>
                  <dd className="mt-1 text-[22px] font-extrabold leading-none tabular-nums">
                    {totalPuasa}
                    <span className="text-[13px] font-semibold text-muted">
                      /30
                    </span>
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
            </section>

            <section className="rounded-card bg-card p-5 shadow-card">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-[16px] font-extrabold">Target khatam</h2>
                {!premium && <span className="text-[12px] font-semibold text-muted">Premium</span>}
              </div>
              {khatam ? (
                <div className="mt-3 space-y-1 text-[13px]">
                  <p className="text-muted">Target: <span className="font-semibold text-ink">{khatam.target}</span> · {khatam.total} halaman</p>
                  <p className="text-muted">Terkumpul: <span className="font-semibold text-ink">{khatam.terkumpul}</span> halaman</p>
                  <p className="text-muted">Sisa: <span className="font-semibold text-ink">{khatam.sisa}</span> halaman</p>
                  <p className="text-[15px] font-extrabold text-ink">Perlu {khatam.perHari} halaman/hari</p>
                  {kebiasaanRingkas.length > 0 && (
                    <div className="pt-2">
                      <p className="text-[13px] font-semibold text-muted">Kebiasaan tambahan</p>
                      <ul className="mt-1 space-y-1">
                        {kebiasaanRingkas.map((k) => (
                          <li key={k.nama} className="flex justify-between"><span className="text-muted">{k.nama}</span><span className="font-semibold tabular-nums text-ink">{k.jumlah} hari</span></li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <p className="mt-2 text-[13px] text-muted">Buka Premium untuk target khatam dan kebiasaan tambahan.</p>
              )}
            </section>

            <section className="rounded-card bg-card p-5 shadow-card">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-[16px] font-extrabold">Statistik rinci</h2>
                {!premium && <span className="text-[12px] font-semibold text-muted">Premium</span>}
              </div>
              {statistik ? (
                <div className="mt-4 space-y-5">
                  <div>
                    <p className="text-[13px] font-semibold text-muted">Konsistensi per sholat</p>
                    <ul className="mt-2 space-y-2">
                      {statistik.konsistensi.map((s) => (
                        <li key={s.nama} className="flex items-center gap-3 text-[13px]">
                          <span className="w-16 shrink-0 text-muted">{s.nama}</span>
                          <div className="h-2 flex-1 rounded-full bg-line">
                            <div className="h-2 rounded-full bg-primary" style={{ width: `%` }} />
                          </div>
                          <span className="w-10 shrink-0 text-right font-semibold tabular-nums text-ink">{s.persen}%</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-[13px] font-semibold text-muted">Tren tilawah per minggu</p>
                    <ul className="mt-2 space-y-2">
                      {statistik.tren.map((t) => (
                        <li key={t.label} className="flex items-baseline justify-between text-[13px]">
                          <span className="text-muted">{t.label}</span>
                          <span className="font-semibold tabular-nums text-ink">{t.halaman} halaman</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-[13px] font-semibold text-muted">Hari terbaik</p>
                    {statistik.terbaik ? (
                      <p className="mt-1 text-[15px] font-semibold text-ink">
                        {(() => {
                          const l = labelTanggal(statistik.terbaik.tanggal);
                          return `${l.hari}, ${l.angka} ${l.bulan}`;
                        })()}{" "}
                        <span className="font-normal text-muted">— {statistik.terbaik.sholat} sholat, {statistik.terbaik.halaman} halaman</span>
                      </p>
                    ) : (
                      <p className="mt-1 text-[13px] text-muted">Belum ada hari tercatat.</p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="mt-2">
                  <p className="text-[13px] text-muted">Buka Premium untuk melihat:</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] text-muted">
                    <li>Konsistensi per sholat</li>
                    <li>Tren tilawah per minggu</li>
                    <li>Hari terbaik</li>
                  </ul>
                </div>
              )}
            </section>

            <section className="rounded-card bg-card p-5 shadow-card md:col-span-2">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-[16px] font-extrabold">Kalender</h2>
                <p className="text-[12px] text-muted">30 hari</p>
              </div>

              <ul
                aria-label="Legenda kalender"
                className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-muted"
              >
                <li className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="size-2.5 rounded-[3px] bg-primary"
                  />
                  Penuh
                </li>
                <li className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="size-2.5 rounded-[3px] bg-partial"
                  />
                  Sebagian
                </li>
                <li className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="size-2.5 rounded-[3px] bg-missed"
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
                      <span aria-hidden="true">{indeks + 1}</span>
                    </li>
                  );
                })}
              </ol>
            </section>
          </>
        )}

        <section className="rounded-card bg-primary-dark p-5 text-white md:col-span-2">
          <h2 className="text-[16px] font-extrabold">
            {premium ? "Akses Premium aktif" : "Akses Premium"}
          </h2>
          <p className="mt-1 text-[13px] text-muted-on-dark">
            {premium
              ? "Kode pembelianmu sudah terhubung ke akun ini."
              : "Statistik rinci dan ekspor data untuk catatanmu."}
          </p>
          {premium ? (
            <a
              href="/api/ekspor"
              className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-amber px-5 text-[15px] font-bold text-ink transition-colors hover:bg-amber-soft focus-visible:outline-white"
            >
              Ekspor data (CSV)
            </a>
          ) : (
            <>
              {lynkUrl && (
                <a
                  href={lynkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-amber px-5 text-[15px] font-bold text-ink transition-colors hover:bg-amber-soft focus-visible:outline-white"
                >
                  Buka Premium
                </a>
              )}
              <Link
                href="/klaim"
                className={`inline-flex min-h-10 w-full items-center justify-center text-[13px] font-semibold text-muted-on-dark underline decoration-white/30 underline-offset-4 ${lynkUrl ? "mt-2" : "mt-4"}`}
              >
                Sudah beli? Klaim akses
              </Link>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
