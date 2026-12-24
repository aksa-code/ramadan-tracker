import { createBrowserClient } from "@supabase/ssr";
import { OPSI_COOKIE_SESI } from "./config";

// Dipakai di komponen "use client" (browser).
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookieOptions: OPSI_COOKIE_SESI }
  );
}
