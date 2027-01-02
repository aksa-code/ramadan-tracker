"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function SignOutButton() {
  const router = useRouter();

  async function keluar() {
    try {
      await fetch("/api/aktivitas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jenis: "logout", sukses: true }),
        keepalive: true,
      });
    } catch {
      // Gagal mencatat log tidak boleh menahan pengguna dari keluar.
    }
    await createClient().auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={keluar}
      className="tekan inline-flex min-h-11 w-full items-center justify-center rounded-row border border-line bg-card px-4 text-[15px] font-semibold text-ink hover:bg-bg"
    >
      Keluar
    </button>
  );
}
