import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import AturSandiForm from "./atur-sandi-form";

export const metadata: Metadata = { title: "Atur kata sandi" };
export const instant = false;

export default async function AturSandiPage() {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  if (!data?.claims) redirect("/login");

  return <AturSandiForm />;
}
