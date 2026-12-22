"use server";

import { TOTAL_HALAMAN } from "@/lib/quran";
import { createClient } from "@/lib/supabase/server";
import { tanggalHariIni } from "@/lib/tanggal";

export type HasilCatatQuran =
  | { ok: true; ditandai: boolean; jumlah: number; terakhir: number }
  | { ok: false; pesan: string };

export async function catatHalamanQuran(
  halaman: number,
  tandai: boolean
): Promise<HasilCatatQuran> {
  const supabase = await createClient();
  const {
    data,
  } = await supabase.auth.getClaims();
  const user = data?.claims;

  if (!user) {
    return { ok: false, pesan: "Sesi berakhir. Masuk lagi untuk mencatat." };
  }

  const { data: profil, error: errorProfil } = await supabase
    .from("profiles")
    .select("is_premium")
    .eq("id", user.sub)
    .maybeSingle();

  if (errorProfil) {
    return { ok: false, pesan: "Gagal memeriksa akses. Coba lagi." };
  }
  if (profil?.is_premium !== true) {
    return { ok: false, pesan: "Fitur ini khusus Premium." };
  }

  const nomor = Math.trunc(halaman);
  if (!Number.isInteger(nomor) || nomor < 1 || nomor > TOTAL_HALAMAN) {
    return { ok: false, pesan: "Halaman tidak valid." };
  }

  const hariIni = tanggalHariIni();

  if (tandai) {
    const { error } = await supabase.from("quran_reads").upsert(
      { user_id: user.sub, read_date: hariIni, page: nomor },
      { onConflict: "user_id,read_date,page", ignoreDuplicates: true }
    );
    if (error) return { ok: false, pesan: "Gagal menyimpan. Coba lagi." };
  } else {
    const { error } = await supabase
      .from("quran_reads")
      .delete()
      .eq("user_id", user.sub)
      .eq("read_date", hariIni)
      .eq("page", nomor);
    if (error) return { ok: false, pesan: "Gagal menyimpan. Coba lagi." };
  }

  const { data: baris, error: errorBaris } = await supabase
    .from("quran_reads")
    .select("page")
    .eq("user_id", user.sub)
    .eq("read_date", hariIni);

  if (errorBaris) {
    return { ok: false, pesan: "Gagal memuat progres hari ini." };
  }

  const halamanHariIni = (baris ?? [])
    .map((item) => Number(item.page))
    .filter(
      (n) => Number.isInteger(n) && n >= 1 && n <= TOTAL_HALAMAN
    );
  const jumlah = halamanHariIni.length;
  const terakhir = halamanHariIni.reduce((maks, n) => Math.max(maks, n), 0);

  if (jumlah > 0) {
    const { error } = await supabase.from("daily_logs").upsert(
      { user_id: user.sub, log_date: hariIni, tilawah_pages: jumlah },
      { onConflict: "user_id,log_date" }
    );
    if (error) {
      console.error("Gagal menyinkronkan tilawah harian:", error.code);
    }
  } else {
    const { error } = await supabase
      .from("daily_logs")
      .update({ tilawah_pages: 0 })
      .eq("user_id", user.sub)
      .eq("log_date", hariIni);
    if (error) {
      console.error("Gagal menyinkronkan tilawah harian:", error.code);
    }
  }

  return { ok: true, ditandai: tandai, jumlah, terakhir };
}
