import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  KEBIASAAN,
  jumlahTilawah,
  normalisasiCatatan,
  normalisasiKebiasaan,
  normalisasiPengaturan,
} from "@/lib/ibadah";
import { hitungMingguan, type LogRekap } from "@/lib/rekap";
import { createClient } from "@/lib/supabase/server";
import {
  LABEL_RAMADAN,
  daftarTanggalRamadan,
  geserTanggal,
  hariKeRamadan,
  tanggalHariIni,
} from "@/lib/tanggal";
import Harian from "./harian";
import Mingguan from "./mingguan";
import MingguanTerkunci from "./mingguan-terkunci";
import Ramadan from "./ramadan";
import Segarkan from "./segarkan";

export const metadata: Metadata = { title: "Rekap" };
export const instant = false;

type Tab = "harian" | "mingguan" | "ramadan";

const DAFTAR_TAB: { id: Tab; label: string }[] = [
  { id: "harian", label: "Harian" },
  { id: "mingguan", label: "Mingguan" },
  { id: "ramadan", label: "Ramadan" },
];

function pilihTab(nilai: string | string[] | undefined): Tab {
  const mentah = Array.isArray(nilai) ? nilai[0] : nilai;
  return mentah === "mingguan" || mentah === "ramadan" ? mentah : "harian";
}

type BarisLog = {
  log_date: string;
  prayers?: unknown;
  fasting?: unknown;
  tilawah_pages?: unknown;
  note?: unknown;
  extras?: unknown;
};

function keLogRekap(baris: BarisLog): LogRekap {
  return { tanggal: baris.log_date, catatan: normalisasiCatatan(baris) };
}

const KARTU = "rounded-card bg-card p-5 shadow-card";
const KOLOM_LOG = "log_date,prayers,fasting,tilawah_pages,note,condition";
const KOLOM_LOG_LENGKAP = `${KOLOM_LOG},extras`;

function KerangkaRekap({
  tab,
  children,
}: {
  tab: Tab;
  children: React.ReactNode;
}) {
  return (
    <div className="lg:grid lg:grid-cols-[360px_1fr] lg:items-start lg:gap-6 lg:pt-6 xl:grid-cols-[380px_1fr]">
      <Segarkan />
      <div className="lg:sticky lg:top-[88px] lg:space-y-4">
        <header className="rounded-b-[32px] bg-primary-dark px-5 pb-6 pt-6 text-white lg:rounded-[32px]">
        <p className="text-[13px] text-muted-on-dark">{LABEL_RAMADAN}</p>
        <h1 className="mt-1 text-[26px] font-extrabold leading-tight tracking-[-0.02em]">
          Rekap
        </h1>
        <nav
          aria-label="Jenis rekap"
          className="mt-4 grid grid-cols-3 gap-1 rounded-full bg-arc-track p-1"
        >
          {DAFTAR_TAB.map((item) => {
            const aktif = item.id === tab;
            return (
              <Link
                key={item.id}
                href={`/rekap?tab=${item.id}`}
                aria-current={aktif ? "page" : undefined}
                className={`tekan inline-flex h-11 items-center justify-center whitespace-nowrap rounded-full px-2 text-[13px] focus-visible:outline-white ${
                  aktif
                    ? "bg-white font-extrabold text-primary-dark"
                    : "font-semibold text-muted-on-dark hover:bg-primary hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>
        <section className="hidden rounded-card bg-card p-5 shadow-card lg:block">
          <h2 className="text-[15px] font-extrabold text-ink">
            {tab === "harian"
              ? "Ringkasan harian"
              : tab === "mingguan"
                ? "Analisis mingguan"
                : "Perjalanan 30 hari"}
          </h2>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            {tab === "harian"
              ? "Pantau catatan hari ini, deret 7 hari terakhir, dan streak beruntunmu."
              : tab === "mingguan"
                ? "Lihat grafik sholat 7 hari, konsistensi per waktu, dan perkembangan tilawah."
                : "Cek kalender penuh Ramadan, progres puasa, dan target khatam."}
          </p>
          <Link
            href="/hari-ini"
            className="mt-3 inline-flex min-h-11 items-center text-[13px] font-semibold text-primary underline decoration-primary/30 underline-offset-4"
          >
            Catat ibadah hari ini
          </Link>
        </section>
      </div>
      <div className="space-y-4 px-5 pt-4 lg:px-0 lg:pt-0">
        {children}
      </div>
    </div>
  );
}

function KartuGagalMuat() {
  return (
    <section role="alert" className={KARTU}>
      <h2 className="text-[16px] font-extrabold">
        Data gagal dimuat. Muat ulang halaman.
      </h2>
    </section>
  );
}

export default async function RekapPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  await connection();
  const supabase = await createClient();
  const {
    data,
  } = await supabase.auth.getClaims();
  const user = data?.claims;

  if (!user) redirect("/login");

  const tab = pilihTab((await searchParams).tab);
  const hariIni = tanggalHariIni();
  const daftarTanggal = daftarTanggalRamadan();
  const tanggalAwal = daftarTanggal[0];
  const tanggalAkhir = daftarTanggal[daftarTanggal.length - 1];
  const dalamRamadan = hariKeRamadan(hariIni) !== null;
  const mulaiHarian = dalamRamadan ? tanggalAwal : geserTanggal(hariIni, -6);

  const queryLogs = (kolom: string, mulai = tanggalAwal, akhir = tanggalAkhir) =>
    supabase
      .from("daily_logs")
      .select(kolom)
      .eq("user_id", user.sub)
      .gte("log_date", mulai)
      .lte("log_date", akhir)
      .returns<BarisLog[]>();

  const [profilRes, logsAwal, setRes, tilawahRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("is_premium")
      .eq("id", user.sub)
      .maybeSingle(),
    tab === "mingguan"
      ? null
      : queryLogs(
          KOLOM_LOG_LENGKAP,
          tab === "harian" ? mulaiHarian : tanggalAwal,
          tab === "harian" && !dalamRamadan ? hariIni : tanggalAkhir
        ),
    tab === "ramadan"
      ? supabase
          .from("user_settings")
          .select("khatam_target_date,khatam_total_pages,kebiasaan")
          .eq("user_id", user.sub)
          .maybeSingle()
      : null,
    tab === "ramadan"
      ? supabase
          .from("daily_logs")
          .select("tilawah_pages")
          .eq("user_id", user.sub)
      : null,
  ]);

  if (profilRes.error) {
    console.error("Gagal memuat profil rekap:", profilRes.error.code);
    return (
      <KerangkaRekap tab={tab}>
        <KartuGagalMuat />
      </KerangkaRekap>
    );
  }

  const premium = profilRes.data?.is_premium === true;
  const lynkUrl = process.env.NEXT_PUBLIC_LYNK_URL?.trim() || "";

  if (tab === "mingguan" && !premium) {
    return (
      <KerangkaRekap tab={tab}>
        <MingguanTerkunci lynkUrl={lynkUrl} />
      </KerangkaRekap>
    );
  }

  const logsRes =
    logsAwal ??
    (await queryLogs(
      KOLOM_LOG_LENGKAP,
      tab === "mingguan"
        ? geserTanggal(hariIni, -13)
        : dalamRamadan
          ? tanggalAwal
          : geserTanggal(hariIni, -13),
      tab === "mingguan" ? hariIni : dalamRamadan ? tanggalAkhir : hariIni
    ));

  let barisLog = (logsRes.data ?? []) as BarisLog[];
  if (logsRes.error) {
    if (tab === "ramadan") {
      const ulang = await queryLogs(KOLOM_LOG);
      if (ulang.error) {
        console.error("Gagal memuat catatan rekap:", ulang.error.code);
        return (
          <KerangkaRekap tab={tab}>
            <KartuGagalMuat />
          </KerangkaRekap>
        );
      }
      barisLog = (ulang.data ?? []) as BarisLog[];
    } else {
      console.error("Gagal memuat catatan rekap:", logsRes.error.code);
      return (
        <KerangkaRekap tab={tab}>
          <KartuGagalMuat />
        </KerangkaRekap>
      );
    }
  }

  const logs = barisLog.map(keLogRekap);

  if (tab !== "ramadan") {
    return (
      <KerangkaRekap tab={tab}>
        {tab === "harian" ? (
          <Harian logs={logs} hariIni={hariIni} dalamRamadan={dalamRamadan} />
        ) : (
          <Mingguan data={hitungMingguan(logs, hariIni)} />
        )}
      </KerangkaRekap>
    );
  }

  let khatam: {
    target: string;
    total: number;
    terkumpul: number;
    sisa: number;
    perHari: number;
  } | null = null;
  let kebiasaanRingkas: { nama: string; jumlah: number }[] = [];

  if (premium) {
    if (!tilawahRes || tilawahRes.error) {
      if (tilawahRes?.error) {
        console.error("Gagal memuat tilawah rekap:", tilawahRes.error.code);
      }
      return (
        <KerangkaRekap tab={tab}>
          <KartuGagalMuat />
        </KerangkaRekap>
      );
    }
    const setData = setRes?.data ?? null;
    const setErr = setRes?.error ?? null;
    const pengaturan = normalisasiPengaturan(
      setErr ? {} : (setData ?? {}),
      tanggalAkhir
    );
    const kebiasaan = setErr ? [] : normalisasiKebiasaan(setData?.kebiasaan);
    const semua = barisLog.map((r) => ({
      halaman:
        typeof r.tilawah_pages === "number"
          ? Math.max(0, Math.trunc(r.tilawah_pages))
          : 0,
      extras:
        typeof r.extras === "object" && r.extras !== null
          ? (r.extras as Record<string, unknown>)
          : {},
    }));
    const terkumpul = jumlahTilawah(tilawahRes.data ?? []);
    const sisa = Math.max(0, pengaturan.khatam_total_pages - terkumpul);
    const hariTersisa = Math.max(
      1,
      Math.floor(
        (Date.parse(pengaturan.khatam_target_date) - Date.parse(hariIni)) /
          86400000
      ) + 1
    );
    khatam = {
      target: pengaturan.khatam_target_date,
      total: pengaturan.khatam_total_pages,
      terkumpul,
      sisa,
      perHari: sisa === 0 ? 0 : Math.ceil(sisa / hariTersisa),
    };
    kebiasaanRingkas = kebiasaan.map((k) => {
      const nama = KEBIASAAN.find((x) => x.kunci === k)?.nama ?? k;
      const jumlah = semua.filter((r) => r.extras[k] === true).length;
      return { nama, jumlah };
    });
  }

  return (
    <KerangkaRekap tab={tab}>
      <Ramadan
        daftarTanggal={daftarTanggal}
        logs={logs}
        hariIni={hariIni}
        premium={premium}
        khatam={khatam}
        kebiasaanRingkas={kebiasaanRingkas}
        lynkUrl={lynkUrl}
      />
    </KerangkaRekap>
  );
}
