import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import MasukanForm from "./masukan-form";

export const metadata: Metadata = { title: "Masukan" };
export const instant = false;

export default async function MasukanPage() {
  await connection();
  const supabase = await createClient();
  const {
    data,
  } = await supabase.auth.getClaims();
  const user = data?.claims;

  if (!user) redirect("/login");

  return (
    <div>
      <header className="rounded-b-[32px] bg-primary-dark px-5 pb-8 pt-6 text-white">
        <p className="text-[13px] text-muted-on-dark">Masukan</p>
        <h1 className="mt-1 text-[26px] font-extrabold tracking-[-0.02em]">
          Testimoni &amp; Saran
        </h1>
      </header>

      <div className="px-5 pt-4">
        <MasukanForm />
      </div>
    </div>
  );
}
