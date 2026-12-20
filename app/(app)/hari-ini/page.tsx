import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  adaAktivitas,
  normalisasiCatatan,
  normalisasiKebiasaan,
  normalisasiPengaturan,
  type KunciKebiasaan,
  type PengaturanPremium,
} from "@/lib/ibadah";
import {
  DURASI_RAMADAN,
  RAMADAN_MULAI,
  geserTanggal,
  hariKeRamadan,
  hitungStreak,
  labelTanggal,
  tanggalHariIni,
} from "@/lib/tanggal";
import HariIni from "./hari-ini";
import MasukanBanner from "./masukan-banner";

export const metadata: Metadata = { title: "Hari ini" };
export const instant = false;

export default async function HariIniPage() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const hariIni = tanggalHariIni();
  const akhirRamadan = geserTanggal(RAMADAN_MULAI, DURASI_RAMADAN - 1);
  const hariRamadan = hariKeRamadan(hariIni);
  const dalamRamadan = hariRamadan !== null;

  const [logHariIni, riwayat, puasa, profil] = await Promise.all([
    supabase
      .from("daily_logs")
      .select("prayers,fasting,tilawah_pages,note")
      .eq("user_id", user.id)
      .eq("log_date", hariIni)
      .maybeSingle(),
    supabase
      .from("daily_logs")
      .select("log_date,prayers,fasting,tilawah_pages,note")
      .eq("user_id", user.id)
      .lt("log_date", hariIni)
      .gte("log_date", RAMADAN_MULAI)
      .lte("log_date", akhirRamadan)
      .order("log_date", { ascending: false })
      .limit(60),
    supabase
      .from("daily_logs")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("fasting", true)
      .gte("log_date", RAMADAN_MULAI)
      .lte("log_date", akhirRamadan),
    supabase
      .from("profiles")
      .select("is_premium")
      .eq("id", user.id)
      .maybeSingle(),
  ]);

  const premium = !profil.error && profil.data?.is_premium === true;
  let pengaturan: PengaturanPremium | null = null;
  let kebiasaan: KunciKebiasaan[] = [];
  let totalTilawahAwal = 0;

  if (premium) {
    const [setRes, allLogs] = await Promise.all([
      supabase
        .from("user_settings")
        .select("khatam_target_date,khatam_total_pages,kebiasaan")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("daily_logs")
        .select("tilawah_pages")
        .eq("user_id", user.id)
        .gte("log_date", RAMADAN_MULAI)
        .lte("log_date", akhirRamadan),
    ]);
    if (allLogs.error) throw new Error("Gagal memuat catatan hari ini.");
    // setRes error => schema-v2 belum dijalankan; pakai bawaan.
    pengaturan = normalisasiPengaturan(setRes.error ? {} : (setRes.data ?? {}), akhirRamadan);
    kebiasaan = setRes.error ? [] : normalisasiKebiasaan(setRes.data?.kebiasaan);
    totalTilawahAwal = (allLogs.data ?? []).reduce((t, r) => {
      const n = typeof r.tilawah_pages === "number" ? r.tilawah_pages : 0;
      return t + Math.max(0, Math.trunc(n));
    }, 0);
  }

  const awal = normalisasiCatatan(logHariIni.error ? {} : (logHariIni.data ?? {}));
  const tanggalAktif = (riwayat.error ? [] : (riwayat.data ?? []))
    .filter((baris) => adaAktivitas(normalisasiCatatan(baris)))
    .map((baris) => baris.log_date as string);
  const streakSebelum = hitungStreak(tanggalAktif, geserTanggal(hariIni, -1));

  const batas30Hari = `${geserTanggal(hariIni, -30)}T00:00:00.000Z`;
  const [totalHariRes, feedbackBaruRes] = await Promise.all([
    supabase
      .from("daily_logs")
      .select("log_date", { count: "exact", head: true })
      .eq("user_id", user.id),
    supabase
      .from("feedback")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("created_at", batas30Hari),
  ]);
  const layakMasukan =
    !totalHariRes.error &&
    (totalHariRes.count ?? 0) >= 5 &&
    !feedbackBaruRes.error &&
    (feedbackBaruRes.count ?? 0) === 0;

  return (
    <>
      <HariIni
        awal={awal}
        hariRamadan={hariRamadan}
        label={labelTanggal(hariIni)}
        streakSebelum={streakSebelum}
        puasaAwal={puasa.error ? 0 : (puasa.count ?? 0)}
        dalamRamadan={dalamRamadan}
        premium={premium}
        pengaturan={pengaturan}
        kebiasaanAwal={kebiasaan}
        totalTilawahAwal={totalTilawahAwal}
      />
      {layakMasukan && <MasukanBanner />}
    </>
  );
}
