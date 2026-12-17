"use server";

import { createClient } from "@/lib/supabase/server";
import {
  normalisasiCatatan,
  normalisasiKebiasaan,
  normalisasiPengaturan,
  type CatatanHarian,
  type KunciKebiasaan,
  type PengaturanPremium,
} from "@/lib/ibadah";
import { RAMADAN_MULAI, DURASI_RAMADAN, geserTanggal, tanggalHariIni } from "@/lib/tanggal";

export type HasilSimpan = { ok: true } | { ok: false; pesan: string };

const BAWAAN_TARGET = geserTanggal(RAMADAN_MULAI, DURASI_RAMADAN - 1);

export async function simpanHariIni(
  masukan: CatatanHarian
): Promise<HasilSimpan> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, pesan: "Sesi berakhir. Masuk lagi untuk menyimpan." };
  }

  const catatan = normalisasiCatatan(masukan);
  let extras = catatan.extras;
  if (Object.keys(extras).length > 0) {
    const { data: profil } = await supabase
      .from("profiles")
      .select("is_premium")
      .eq("id", user.id)
      .maybeSingle();
    if (profil?.is_premium !== true) extras = {};
  }

  const baris = {
    user_id: user.id,
    log_date: tanggalHariIni(),
    prayers: catatan.prayers,
    fasting: catatan.fasting,
    tilawah_pages: catatan.tilawah_pages,
    note: catatan.note,
  };
  let { error } = await supabase
    .from("daily_logs")
    .upsert({ ...baris, extras }, { onConflict: "user_id,log_date" });
  // Fallback bila schema-v2 (kolom extras) belum dijalankan.
  if (error) {
    ({ error } = await supabase
      .from("daily_logs")
      .upsert(baris, { onConflict: "user_id,log_date" }));
  }

  if (error) {
    return {
      ok: false,
      pesan: "Belum tersimpan. Periksa koneksi, lalu coba lagi.",
    };
  }

  return { ok: true };
}

export async function simpanPengaturan(
  masukan: Partial<PengaturanPremium> & { kebiasaan?: KunciKebiasaan[] }
): Promise<HasilSimpan> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, pesan: "Sesi berakhir. Masuk lagi untuk menyimpan." };
  }

  const { data: profil } = await supabase
    .from("profiles")
    .select("is_premium")
    .eq("id", user.id)
    .maybeSingle();
  if (profil?.is_premium !== true) {
    return { ok: false, pesan: "Fitur ini khusus Premium." };
  }

  const pengaturan = normalisasiPengaturan(masukan, BAWAAN_TARGET);
  const kebiasaan = normalisasiKebiasaan(masukan.kebiasaan ?? []);

  const { error } = await supabase.from("user_settings").upsert(
    {
      user_id: user.id,
      khatam_target_date: pengaturan.khatam_target_date,
      khatam_total_pages: pengaturan.khatam_total_pages,
      kebiasaan,
    },
    { onConflict: "user_id" }
  );

  if (error) {
    return { ok: false, pesan: "Belum tersimpan. Periksa koneksi, lalu coba lagi." };
  }

  return { ok: true };
}
