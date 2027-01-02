"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  cocokSandiAdmin,
  isAdminEmail,
  sandiAdminTerpasang,
  setSesiAdmin,
} from "@/lib/admin";
import {
  catatAktivitas,
  hitungAktivitas,
  ipDariHeader,
} from "@/lib/audit";

export type HasilLoginAdmin = { ok: true } | { ok: false; pesan: string };

const BATAS_GAGAL = 10;
const JENDELA_MENIT = 15;

export async function masukAdmin(
  _sebelumnya: HasilLoginAdmin | null,
  formData: FormData
): Promise<HasilLoginAdmin> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const sandi = String(formData.get("sandi") ?? "");

  if (!sandiAdminTerpasang()) {
    return { ok: false, pesan: "ADMIN_PASSWORD belum diatur di server." };
  }

  const ip = ipDariHeader(await headers());
  if (
    ip &&
    (await hitungAktivitas({
      jenis: "admin",
      ip,
      menit: JENDELA_MENIT,
      sukses: false,
    })) >= BATAS_GAGAL
  ) {
    return {
      ok: false,
      pesan: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi.",
    };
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
