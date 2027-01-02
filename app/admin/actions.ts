"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { bacaSesiAdmin, hapusSesiAdmin } from "@/lib/admin";
import { catatAktivitas } from "@/lib/audit";
import { createAdminClient } from "@/lib/supabase/admin";

export type HasilModerasi = { ok: true } | { ok: false; pesan: string };

export async function keluarAdmin(): Promise<void> {
  const sesi = await bacaSesiAdmin();
  await hapusSesiAdmin();
  if (sesi) {
    await catatAktivitas({
      jenis: "admin",
      email: sesi.email,
      sukses: true,
      detail: "keluar panel admin",
    });
  }
  redirect("/admin/login");
}

export async function moderasiMasukan(formData: FormData): Promise<HasilModerasi> {
  const sesi = await bacaSesiAdmin();

  if (!sesi) {
    return { ok: false, pesan: "Sesi admin berakhir. Masuk lagi." };
  }

  const id = formData.get("id");
  const status = formData.get("status");
  if (typeof id !== "string" || !id) {
    return { ok: false, pesan: "Masukan tidak ditemukan." };
  }
  if (status !== "disetujui" && status !== "ditolak" && status !== "baru") {
    return { ok: false, pesan: "Status tidak dikenal." };
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("feedback")
    .update({ status })
    .eq("id", id);

  if (error) {
    return { ok: false, pesan: "Status gagal disimpan. Coba lagi." };
  }

  await catatAktivitas({
    jenis: "admin",
    email: sesi.email,
    sukses: true,
    detail: `ubah status masukan menjadi ${status}`,
  });

  revalidatePath("/admin");
  return { ok: true };
}
