"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function SignOutButton() {
  const router = useRouter();

  async function keluar() {
    await createClient().auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={keluar}
      className="inline-flex min-h-11 w-full items-center justify-center rounded-row border border-line bg-card px-4 text-[15px] font-semibold text-ink transition-colors hover:bg-bg"
    >
      Keluar
    </button>
  );
}
