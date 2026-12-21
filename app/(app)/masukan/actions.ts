"use server";

import { createClient } from "@/lib/supabase/server";

export type HasilMasukan = { ok: true } | { ok: false; pesan: string };

export async function kirimMasukan(masukan: {
  jenis: string;
  nilai: number | null;
  pesan: string;
  bolehDipublikasikan: boolean;
  namaTampil: string;
}): Promise<HasilMasukan> {
  const supabase = await createClient();
  const {
    data,
  } = await supabase.auth.getClaims();
  const user = data?.claims;

  if (!user) {
    return { ok: false, pesan: "Sesi berakhir. Masuk lagi untuk mengirim." };
  }

  const jenis = masukan.jenis === "testimoni" ? "testimoni" : masukan.jenis === "saran" ? "saran" : null;
  if (!jenis) {
    return { ok: false, pesan: "Pilih jenis masukan terlebih dahulu." };
  }

  const pesan = masukan.pesan.trim();
  if (pesan.length < 10) {
    return { ok: false, pesan: "Pesan minimal 10 karakter." };
  }
  if (pesan.length > 600) {
    return { ok: false, pesan: "Pesan maksimal 600 karakter." };
  }

  let nilai: number | null = null;
  if (masukan.nilai !== null) {
    if (!Number.isInteger(masukan.nilai) || masukan.nilai < 1 || masukan.nilai > 5) {
      return { ok: false, pesan: "Pilih penilaian antara 1 sampai 5." };
    }
    nilai = masukan.nilai;
  }

  const bolehDipublikasikan = Boolean(masukan.bolehDipublikasikan);
  const namaTrim = bolehDipublikasikan ? masukan.namaTampil.trim() : "";
  if (namaTrim.length > 40) {
    return { ok: false, pesan: "Nama tampilan maksimal 40 karakter." };
  }

  const { error } = await supabase.from("feedback").insert({
    user_id: user.sub,
    jenis,
    pesan,
    nilai,
    boleh_dipublikasikan: bolehDipublikasikan,
    nama_tampil: namaTrim.length > 0 ? namaTrim : null,
    status: "baru",
  });

  if (error) {
    return {
      ok: false,
      pesan: "Belum terkirim. Coba lagi beberapa saat lagi.",
    };
  }

  return { ok: true };
}
