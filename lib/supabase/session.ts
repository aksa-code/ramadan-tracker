import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { OPSI_COOKIE_SESI } from "./config";

// Halaman yang wajib login.
const HALAMAN_PRIVAT = [
  "/hari-ini",
  "/quran",
  "/rekap",
  "/klaim",
  "/laporan",
  "/atur-sandi",
];

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: OPSI_COOKIE_SESI,
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // getClaims() memverifikasi JWT secara lokal (kunci asimetris), tanpa round-trip ke server Auth.
  const {
    data,
  } = await supabase.auth.getClaims();
  const user = data?.claims;

  const path = request.nextUrl.pathname;
  const privat = HALAMAN_PRIVAT.some(
    (p) => path === p || path.startsWith(p + "/")
  );

  const alihkan = (tujuan: string) => {
    const url = request.nextUrl.clone();
    url.pathname = tujuan;
    url.search = "";
    const redirect = NextResponse.redirect(url);
    // Bawa cookie sesi yang baru disegarkan.
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  };

  if (!user && privat) return alihkan("/login");
  if (user && path === "/login") return alihkan("/hari-ini");

  return response;
}
