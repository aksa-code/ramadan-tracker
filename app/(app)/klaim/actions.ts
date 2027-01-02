"use server";

import { revalidatePath } from "next/cache";
import { catatAktivitas } from "@/lib/audit";
import { createClient } from "@/lib/supabase/server";

export type HasilKlaim = { ok: true } | { ok: false; pesan: string };

export async function klaimAkses(
  kode: string,
  emailCheckout: string
): Promise<HasilKlaim> {
  const supabase = await createClient();
  const {
    data: sesi,
  } = await supabase.auth.getClaims();
  const user = sesi?.claims;

  if (!user) {
    return { ok: false, pesan: "Sesi berakhir. Masuk lagi, lalu coba klaim." };
  }

  const refId = kode.trim();
  const email = emailCheckout.trim();
  if (!refId || refId.length > 120 || !email) {
    return { ok: false, pesan: "Kode atau email tidak cocok, atau kode sudah dipakai." };
  }

  const { data, error } = await supabase.rpc("claim_purchase", {
    p_ref_id: refId,
    p_email: email,
  });

  if (error) {
    return { ok: false, pesan: "Terjadi kesalahan. Coba lagi sebentar." };
  }

  const emailSesi = user.email ?? null;

  if (data === "ok") {
    await catatAktivitas({
      jenis: "klaim",
      email: emailSesi,
      userId: user.sub,
      sukses: true,
      detail: "berhasil",
    });
    revalidatePath("/klaim");
    revalidatePath("/rekap");
    return { ok: true };
  }

  if (data === "tunggu") {
    await catatAktivitas({
      jenis: "klaim",
      email: emailSesi,
      userId: user.sub,
      sukses: false,
      detail: "dibatasi sementara",
    });
    return {
      ok: false,
      pesan: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi.",
    };
  }

  await catatAktivitas({
    jenis: "klaim",
    email: emailSesi,
    userId: user.sub,
    sukses: false,
    detail: "kode atau email tidak cocok",
  });
  return { ok: false, pesan: "Kode atau email tidak cocok, atau kode sudah dipakai." };
}
