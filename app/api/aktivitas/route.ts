import { NextResponse } from "next/server";
import { catatAktivitas } from "@/lib/audit";
import { createClient } from "@/lib/supabase/server";

const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const data = body as Record<string, unknown>;
  const jenis = data.jenis;
  if (jenis !== "login" && jenis !== "logout") {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const sukses = Boolean(data.sukses);
  const emailBody =
    typeof data.email === "string" && POLA_EMAIL.test(data.email.trim())
      ? data.email.trim().toLowerCase()
      : null;

  const supabase = await createClient();
  const { data: sesi } = await supabase.auth.getClaims();
  const claims = sesi?.claims;
  const emailSesi =
    typeof claims?.email === "string" ? claims.email : null;
  const userId = typeof claims?.sub === "string" ? claims.sub : null;

  await catatAktivitas({
    jenis,
    email: emailSesi ?? emailBody,
    userId,
    sukses,
    detail: jenis === "logout" ? "keluar" : sukses ? "berhasil" : "gagal",
  });

  return NextResponse.json({ ok: true });
}
