import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const NAMA_COOKIE = "sesi_admin";
const UMUR_DETIK = 60 * 60 * 12;

export function daftarAdmin(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return daftarAdmin().includes(email.trim().toLowerCase());
}

export function sandiAdminTerpasang(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD);
}

export function cocokSandiAdmin(sandi: string): boolean {
  const asli = process.env.ADMIN_PASSWORD ?? "";
  if (!asli || !sandi) return false;
  const a = Buffer.from(sandi, "utf8");
  const b = Buffer.from(asli, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function tandaTangan(payload: string): string {
  return createHmac("sha256", process.env.ADMIN_PASSWORD ?? "")
    .update(payload)
    .digest("base64url");
}

function buatTokenAdmin(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      email: email.trim().toLowerCase(),
      exp: Date.now() + UMUR_DETIK * 1000,
    })
  ).toString("base64url");
  return `${payload}.${tandaTangan(payload)}`;
}

function verifikasiTokenAdmin(
  token: string | undefined
): { email: string } | null {
  if (!token || !sandiAdminTerpasang()) return null;
  const [payload, tanda] = token.split(".");
  if (!payload || !tanda) return null;

  const harap = Buffer.from(tandaTangan(payload));
  const ada = Buffer.from(tanda);
  if (harap.length !== ada.length || !timingSafeEqual(harap, ada)) {
    return null;
  }

  try {
    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { email?: unknown; exp?: unknown };
    if (
      typeof data.email !== "string" ||
      typeof data.exp !== "number" ||
      data.exp < Date.now() ||
      !isAdminEmail(data.email)
    ) {
      return null;
    }
    return { email: data.email };
  } catch {
    return null;
  }
}

export async function bacaSesiAdmin(): Promise<{ email: string } | null> {
  const store = await cookies();
  return verifikasiTokenAdmin(store.get(NAMA_COOKIE)?.value);
}

export async function setSesiAdmin(email: string) {
  const store = await cookies();
  store.set(NAMA_COOKIE, buatTokenAdmin(email), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: UMUR_DETIK,
  });
}

export async function hapusSesiAdmin() {
  const store = await cookies();
  store.set(NAMA_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}
