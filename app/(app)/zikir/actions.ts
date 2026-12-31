"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { tanggalHariIni } from "@/lib/tanggal";
import { KUNCI_ZIKIR } from "@/lib/zikir";

export type HasilTandaiZikir =
  | { ok: true; ditandai: boolean }
  | { ok: false; pesan: string };

function objek(nilai: unknown): Record<string, unknown> {
  return typeof nilai === "object" && nilai !== null && !Array.isArray(nilai)
    ? (nilai as Record<string, unknown>)
    : {};
}

export async function tandaiZikir(
  waktu: "pagi" | "petang",
  tandai: boolean
): Promise<HasilTandaiZikir> {
  if (waktu !== "pagi" && waktu !== "petang") {
    return { ok: false, pesan: "Waktu zikir tidak valid." };
  }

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

  const hariIni = tanggalHariIni();
  const kunci = KUNCI_ZIKIR[waktu];
  const [logRes, setelanRes] = await Promise.all([
    supabase
      .from("daily_logs")
      .select("extras")
      .eq("user_id", user.sub)
      .eq("log_date", hariIni)
      .maybeSingle(),
    supabase
      .from("user_settings")
      .select("kebiasaan")
      .eq("user_id", user.sub)
      .maybeSingle(),
  ]);

  if (logRes.error || setelanRes.error) {
    return { ok: false, pesan: "Gagal memuat zikir hari ini." };
  }

  const extrasLama = objek(logRes.data?.extras);
  const sudahDitandai = extrasLama[kunci] === true;

  if (tandai) {
    const kebiasaanLama = Array.isArray(setelanRes.data?.kebiasaan)
      ? setelanRes.data.kebiasaan.filter(
          (item): item is string => typeof item === "string"
        )
      : [];

    if (!kebiasaanLama.includes(kunci)) {
      const { error } = await supabase.from("user_settings").upsert(
        {
          user_id: user.sub,
          kebiasaan: [...kebiasaanLama, kunci],
        },
        { onConflict: "user_id" }
      );
      if (error) {
        return { ok: false, pesan: "Gagal menyimpan kebiasaan. Coba lagi." };
      }
    }
  }

  if (tandai !== sudahDitandai) {
    const extrasBaru = { ...extrasLama, [kunci]: tandai === true };
    const { error: errorLog } = await supabase.from("daily_logs").upsert(
      {
        user_id: user.sub,
        log_date: hariIni,
        extras: extrasBaru,
      },
      { onConflict: "user_id,log_date" }
    );

    if (errorLog) {
      return { ok: false, pesan: "Gagal menyimpan zikir hari ini. Coba lagi." };
    }
  }

  revalidatePath("/zikir");
  revalidatePath("/hari-ini");
  revalidatePath("/rekap");
  revalidatePath("/laporan");
  return { ok: true, ditandai: tandai === true };
}
