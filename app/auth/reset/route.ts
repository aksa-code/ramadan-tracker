import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Tujuan tautan atur ulang kata sandi: menukar kode menjadi sesi pemulihan.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}/atur-sandi`);
  }

  const gagal = searchParams.has("error") || Boolean(code);
  return NextResponse.redirect(
    `${origin}/login${gagal ? "?galat=tautan" : ""}`
  );
}
