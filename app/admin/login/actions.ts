"use server";

import { redirect } from "next/navigation";
import {
  cocokSandiAdmin,
  isAdminEmail,
  sandiAdminTerpasang,
  setSesiAdmin,
} from "@/lib/admin";
import { catatAktivitas } from "@/lib/audit";

export type HasilLoginAdmin = { ok: true } | { ok: false; pesan: string };

export async function masukAdmin(
  _sebelumnya: HasilLoginAdmin | null,
  formData: FormData
): Promise<HasilLoginAdmin> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const sandi = String(formData.get("sandi") ?? "");

  if (!sandiAdminTerpasang()) {
    return { ok: false, pesan: "ADMIN_PASSWORD belum diatur di server." };
  }

  if (!isAdminEmail(email) || !cocokSandiAdmin(sandi)) {
    await catatAktivitas({
      jenis: "admin",
      email: email || null,
      sukses: false,
      detail: "login admin gagal",
    });
    return { ok: false, pesan: "Email atau sandi admin salah." };
  }

  await setSesiAdmin(email);
  await catatAktivitas({
    jenis: "admin",
    email,
    sukses: true,
    detail: "login admin berhasil",
  });
  redirect("/admin");
}
