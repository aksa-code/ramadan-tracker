import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";

export type InputLog = {
  jenis: "login" | "logout" | "klaim" | "webhook" | "admin";
  email?: string | null;
  userId?: string | null;
  sukses?: boolean;
  detail?: string | null;
};

export function ipDariHeader(h: Headers): string | null {
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || h.get("x-real-ip") || null;
}

export async function hitungAktivitas(opsi: {
  jenis: InputLog["jenis"] | InputLog["jenis"][];
  ip: string;
  menit: number;
  sukses?: boolean;
}): Promise<number> {
  try {
    let kueri = createAdminClient()
      .from("security_logs")
      .select("id", { count: "exact", head: true })
      .eq("ip", opsi.ip.slice(0, 100))
      .gte(
        "created_at",
        new Date(Date.now() - opsi.menit * 60_000).toISOString()
      );
    kueri = Array.isArray(opsi.jenis)
      ? kueri.in("jenis", opsi.jenis)
      : kueri.eq("jenis", opsi.jenis);
    if (typeof opsi.sukses === "boolean") {
      kueri = kueri.eq("sukses", opsi.sukses);
    }
    const { count, error } = await kueri;
    return error ? 0 : count ?? 0;
  } catch {
    return 0;
  }
}

export async function catatAktivitas(input: InputLog) {
  try {
    const h = await headers();
    const ip = ipDariHeader(h);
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
