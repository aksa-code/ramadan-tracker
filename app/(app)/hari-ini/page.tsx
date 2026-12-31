import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  adaAktivitas,
  jumlahTilawah,
  normalisasiCatatan,
  normalisasiJenisKelamin,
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
    data,
  } = await supabase.auth.getClaims();
  const user = data?.claims;

  if (!user) redirect("/login");

  const hariIni = tanggalHariIni();
  const akhirRamadan = geserTanggal(RAMADAN_MULAI, DURASI_RAMADAN - 1);
  const hariRamadan = hariKeRamadan(hariIni);
  const dalamRamadan = hariRamadan !== null;

  const [logHariIni, riwayat, profil, setRes, tilawahRes] = await Promise.all([
    supabase
      .from("daily_logs")
      .select("prayers,fasting,tilawah_pages,note,condition,extras")
      .eq("user_id", user.sub)
      .eq("log_date", hariIni)
      .maybeSingle(),
    supabase
      .from("daily_logs")
      .select("log_date,prayers,fasting,tilawah_pages,note,condition,extras")
      .eq("user_id", user.sub)
      .lt("log_date", hariIni)
      .gte("log_date", RAMADAN_MULAI)
      .lte("log_date", akhirRamadan)
      .order("log_date", { ascending: false })
      .limit(60),
    supabase
      .from("profiles")
      .select("is_premium,gender")
      .eq("id", user.sub)
      .maybeSingle(),
    supabase
      .from("user_settings")
      .select("khatam_target_date,khatam_total_pages,kebiasaan")
      .eq("user_id", user.sub)
      .maybeSingle(),
    supabase
      .from("daily_logs")
      .select("tilawah_pages")
      .eq("user_id", user.sub),
  ]);

  const jenisKelamin = profil.error
    ? null
    : normalisasiJenisKelamin((profil.data as { gender?: unknown } | null)?.gender);
  const bolehHaid = jenisKelamin !== "laki";
  const awal = normalisasiCatatan(
    logHariIni.error ? {} : (logHariIni.data ?? {}),
    bolehHaid
  );
  const riwayatAman = riwayat.error ? [] : (riwayat.data ?? []);
  const premium = !profil.error && profil.data?.is_premium === true;
  let pengaturan: PengaturanPremium | null = null;
  let kebiasaan: KunciKebiasaan[] = [];
  let totalTilawahAwal = 0;

  if (premium) {
    if (riwayat.error || tilawahRes.error) {
      throw new Error("Gagal memuat catatan hari ini.");
    }
    // setRes error => schema-v2 belum dijalankan; pakai bawaan.
    pengaturan = normalisasiPengaturan(
      setRes.error ? {} : (setRes.data ?? {}),
      akhirRamadan
    );
    kebiasaan = setRes.error
      ? []
      : normalisasiKebiasaan(
          (setRes.data as { kebiasaan?: unknown } | null)?.kebiasaan
        );
    totalTilawahAwal = jumlahTilawah(tilawahRes.data ?? []);
  }

  const tanggalAktif = riwayatAman
    .filter((baris) => {
      const catatan = normalisasiCatatan(baris);
      return adaAktivitas(catatan) || catatan.condition === "haid";
    })
    .map((baris) => baris.log_date as string);
  const streakSebelum = hitungStreak(tanggalAktif, geserTanggal(hariIni, -1));
  const puasaAwal =
    riwayatAman.filter((baris) => baris.fasting === true).length +
    (dalamRamadan && awal.fasting ? 1 : 0);

  return (
    <>
      <HariIni
        key={hariIni}
        awal={awal}
        jenisKelamin={jenisKelamin}
        hariRamadan={hariRamadan}
        label={labelTanggal(hariIni)}
        streakSebelum={streakSebelum}
        puasaAwal={puasaAwal}
        dalamRamadan={dalamRamadan}
        premium={premium}
        pengaturan={pengaturan}
        kebiasaanAwal={kebiasaan}
        totalTilawahAwal={totalTilawahAwal}
      />
      <MasukanBanner />
    </>
  );
}
