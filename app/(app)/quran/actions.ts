"use server";

import { revalidatePath } from "next/cache";
import { TOTAL_HALAMAN, hitungTilawahSetelahTanda } from "@/lib/quran";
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
  const mauTandai = tandai === true;

  const hariIni = tanggalHariIni();
  const [hariRes, logRes] = await Promise.all([
    supabase
      .from("quran_reads")
      .select("page")
      .eq("user_id", user.sub)
      .eq("read_date", hariIni),
    supabase
      .from("daily_logs")
      .select("tilawah_pages")
      .eq("user_id", user.sub)
      .eq("log_date", hariIni)
      .maybeSingle(),
  ]);

  if (hariRes.error || logRes.error) {
    return { ok: false, pesan: "Gagal memuat tilawah hari ini." };
  }

  const halamanLama = (hariRes.data ?? [])
    .map((item) => Number(item.page))
    .filter(
      (n) => Number.isInteger(n) && n >= 1 && n <= TOTAL_HALAMAN
    );
  const tilawahLama =
    typeof logRes.data?.tilawah_pages === "number" &&
    Number.isFinite(logRes.data.tilawah_pages)
      ? Math.min(Math.max(Math.trunc(logRes.data.tilawah_pages), 0), 9999)
      : 0;
  const sudahDitandai = halamanLama.includes(nomor);
  const berubah = mauTandai ? !sudahDitandai : sudahDitandai;
  let halamanBaru = halamanLama;

  if (berubah) {
    if (mauTandai) {
      const { data: masuk, error } = await supabase
        .from("quran_reads")
        .upsert(
          { user_id: user.sub, read_date: hariIni, page: nomor },
          { onConflict: "user_id,read_date,page", ignoreDuplicates: true }
        )
        .select("page");
      if (error) return { ok: false, pesan: "Gagal menyimpan. Coba lagi." };
      if (!masuk || masuk.length === 0) {
        return { ok: false, pesan: "Status halaman berubah. Coba lagi." };
      }
      halamanBaru = [...halamanLama, nomor];
    } else {
      const { data: keluar, error } = await supabase
        .from("quran_reads")
        .delete()
        .eq("user_id", user.sub)
        .eq("read_date", hariIni)
        .eq("page", nomor)
        .select("page");
      if (error) return { ok: false, pesan: "Gagal menyimpan. Coba lagi." };
      if (!keluar || keluar.length === 0) {
        return { ok: false, pesan: "Status halaman berubah. Coba lagi." };
      }
      halamanBaru = halamanLama.filter((n) => n !== nomor);
    }

    const tilawahBaru = hitungTilawahSetelahTanda(
      tilawahLama,
      halamanLama.length,
      halamanBaru.length
    );

    if (tilawahBaru !== tilawahLama) {
      const { error } = await supabase.from("daily_logs").upsert(
        { user_id: user.sub, log_date: hariIni, tilawah_pages: tilawahBaru },
        { onConflict: "user_id,log_date" }
      );
      if (error) {
        console.error("Gagal menyinkronkan tilawah harian:", error.code);
        if (mauTandai) {
          const { error: batal } = await supabase
            .from("quran_reads")
            .delete()
            .eq("user_id", user.sub)
            .eq("read_date", hariIni)
            .eq("page", nomor);
          if (batal) {
            console.error("Gagal mengembalikan tanda halaman:", batal.code);
          }
        } else {
          const { error: balik } = await supabase.from("quran_reads").insert({
            user_id: user.sub,
            read_date: hariIni,
            page: nomor,
          });
          if (balik) {
            console.error("Gagal mengembalikan tanda halaman:", balik.code);
          }
        }
        return {
          ok: false,
          pesan: "Gagal menyimpan tilawah hari ini. Coba lagi.",
        };
      }
    }
  }

  const jumlah = halamanBaru.length;
  const terakhir = halamanBaru.reduce((maks, n) => Math.max(maks, n), 0);
  revalidatePath("/hari-ini");
  revalidatePath("/rekap");
  revalidatePath("/laporan");
  return { ok: true, ditandai: halamanBaru.includes(nomor), jumlah, terakhir };
}
