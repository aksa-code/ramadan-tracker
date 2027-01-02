import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";

export type InputLog = {
  jenis: "login" | "logout" | "klaim" | "webhook" | "admin";
  email?: string | null;
  userId?: string | null;
  sukses?: boolean;
  detail?: string | null;
};

export async function catatAktivitas(input: InputLog) {
  try {
    const h = await headers();
    const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
    const ip = forwarded || h.get("x-real-ip") || null;
    const userAgent = h.get("user-agent");
    const supabase = createAdminClient();

    await supabase.from("security_logs").insert({
      jenis: input.jenis,
      email: input.email ? input.email.trim().toLowerCase().slice(0, 320) : null,
      user_id: input.userId ?? null,
      sukses: input.sukses ?? true,
      ip: ip ? ip.slice(0, 100) : null,
      user_agent: userAgent ? userAgent.slice(0, 500) : null,
      detail: input.detail ? input.detail.slice(0, 500) : null,
    });
  } catch {
    // Pencatatan tidak boleh menggagalkan alur utama.
  }
}
