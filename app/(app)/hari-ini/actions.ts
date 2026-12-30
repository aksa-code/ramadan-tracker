"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  normalisasiCatatan,
  normalisasiJenisKelamin,
  normalisasiKebiasaan,
  normalisasiPengaturan,
  type CatatanHarian,
  type KunciKebiasaan,
  type PengaturanPremium,
} from "@/lib/ibadah";
import { rencanaTandaHalaman } from "@/lib/quran";
import { RAMADAN_MULAI, DURASI_RAMADAN, geserTanggal, tanggalHariIni } from "@/lib/tanggal";

export type HasilSimpan = { ok: true } | { ok: false; pesan: string };

const BAWAAN_TARGET = geserTanggal(RAMADAN_MULAI, DURASI_RAMADAN - 1);

export async function simpanHariIni(
  masukan: CatatanHarian
): Promise<HasilSimpan> {
  const supabase = await createClient();
  const {
    data,
  } = await supabase.auth.getClaims();
  const user = data?.claims;

  if (!user) {
    return { ok: false, pesan: "Sesi berakhir. Masuk lagi untuk menyimpan." };
  }

  const hariIni = tanggalHariIni();
  const [profilRes, hariRes, terakhirRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("is_premium,gender")
      .eq("id", user.sub)
      .maybeSingle(),
    supabase
      .from("quran_reads")
      .select("page")
      .eq("user_id", user.sub)
      .eq("read_date", hariIni),
    supabase
      .from("quran_reads")
      .select("page")
      .eq("user_id", user.sub)
      .order("page", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  const premium = !profilRes.error && profilRes.data?.is_premium === true;
  const jenisKelamin = profilRes.error
    ? null
    : normalisasiJenisKelamin(
        (profilRes.data as { gender?: unknown } | null)?.gender
      );
  const catatan = normalisasiCatatan(masukan, jenisKelamin !== "laki");
  const extras = premium ? catatan.extras : {};
  let tambah: number[] = [];
  let hapus: number[] = [];

  if (premium) {
    if (hariRes.error || terakhirRes.error) {
      return { ok: false, pesan: "Gagal menyimpan. Coba lagi." };
    }
    const halamanHariIni = (hariRes.data ?? []).map((item) =>
      Number(item.page)
    );
    const rencana = rencanaTandaHalaman(
      halamanHariIni,
      catatan.tilawah_pages,
      Number(terakhirRes.data?.page ?? 0)
    );
    tambah = rencana.tambah;
    hapus = rencana.hapus;

    if (tambah.length > 0) {
      const { error } = await supabase.from("quran_reads").upsert(
        tambah.map((page) => ({
          user_id: user.sub,
          read_date: hariIni,
          page,
        })),
        { onConflict: "user_id,read_date,page", ignoreDuplicates: true }
      );
      if (error) {
        return { ok: false, pesan: "Gagal menyimpan. Coba lagi." };
      }
    } else if (hapus.length > 0) {
      const { error } = await supabase
        .from("quran_reads")
        .delete()
        .eq("user_id", user.sub)
        .eq("read_date", hariIni)
        .in("page", hapus);
      if (error) {
        return { ok: false, pesan: "Gagal menyimpan. Coba lagi." };
      }
    }
  }

  const baris = {
    user_id: user.sub,
    log_date: hariIni,
    prayers: catatan.prayers,
    fasting: catatan.fasting,
    tilawah_pages: catatan.tilawah_pages,
    note: catatan.note,
    condition: catatan.condition,
  };
  const { error } = await supabase
    .from("daily_logs")
    .upsert({ ...baris, extras }, { onConflict: "user_id,log_date" });

  if (error) {
    if (tambah.length > 0) {
      await supabase
        .from("quran_reads")
        .delete()
        .eq("user_id", user.sub)
        .eq("read_date", hariIni)
        .in("page", tambah);
    } else if (hapus.length > 0) {
      await supabase.from("quran_reads").upsert(
        hapus.map((page) => ({
          user_id: user.sub,
          read_date: hariIni,
          page,
        })),
        { onConflict: "user_id,read_date,page", ignoreDuplicates: true }
      );
    }
    return {
      ok: false,
      pesan: "Gagal menyimpan. Coba lagi.",
    };
  }

  if (tambah.length > 0 || hapus.length > 0) {
    revalidatePath("/quran");
  }
  revalidatePath("/rekap");
  revalidatePath("/laporan");
  return { ok: true };
}

export async function simpanPengaturan(
  masukan: Partial<PengaturanPremium> & { kebiasaan?: KunciKebiasaan[] }
): Promise<HasilSimpan> {
  const supabase = await createClient();
  const {
    data,
  } = await supabase.auth.getClaims();
  const user = data?.claims;

  if (!user) {
    return { ok: false, pesan: "Sesi berakhir. Masuk lagi untuk menyimpan." };
  }

  const { data: profil } = await supabase
    .from("profiles")
    .select("is_premium")
    .eq("id", user.sub)
    .maybeSingle();
  if (profil?.is_premium !== true) {
    return { ok: false, pesan: "Fitur ini khusus Premium." };
  }

  const pengaturan = normalisasiPengaturan(masukan, BAWAAN_TARGET);
  const kebiasaan = normalisasiKebiasaan(masukan.kebiasaan ?? []);

  const { error } = await supabase.from("user_settings").upsert(
    {
      user_id: user.sub,
      khatam_target_date: pengaturan.khatam_target_date,
      khatam_total_pages: pengaturan.khatam_total_pages,
      kebiasaan,
    },
    { onConflict: "user_id" }
  );

  if (error) {
    return { ok: false, pesan: "Belum tersimpan. Periksa koneksi, lalu coba lagi." };
  }

  revalidatePath("/rekap");
  revalidatePath("/laporan");
  return { ok: true };
}
