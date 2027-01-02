import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import KeteranganPremium from "@/components/keterangan-premium";
import SignOutButton from "@/components/sign-out-button";
import TautanLegal from "@/components/tautan-legal";
import { isAdminEmail } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import KlaimForm from "./klaim-form";

export const metadata: Metadata = { title: "Akses" };
export const instant = false;

export default async function KlaimPage() {
  await connection();
  const supabase = await createClient();
  const {
    data,
  } = await supabase.auth.getClaims();
  const user = data?.claims;

  if (!user) redirect("/login");

  const { data: profil, error } = await supabase
    .from("profiles")
    .select("is_premium")
    .eq("id", user.sub)
    .maybeSingle();

  if (error) throw new Error("Gagal memuat status akses.");

  const premium = Boolean(profil?.is_premium);
  const admin = isAdminEmail(user.email);
  const lynkUrl = process.env.NEXT_PUBLIC_LYNK_URL?.trim();

  return (
    <div className="lg:grid lg:grid-cols-[360px_1fr] lg:items-start lg:gap-6 lg:pt-6 xl:grid-cols-[380px_1fr]">
      <div className="lg:sticky lg:top-[88px] lg:space-y-4">
        <header className="rounded-b-[32px] bg-primary-dark px-5 pb-8 pt-6 text-white lg:rounded-[32px]">
          <p className="text-[13px] text-muted-on-dark">Akun</p>
          <h1 className="mt-1 text-[26px] font-extrabold tracking-[-0.02em]">
            Akses
          </h1>
        </header>

        <section className="hidden rounded-card bg-card p-5 shadow-card lg:block">
          <h2 className="text-[15px] font-extrabold">Cara klaim</h2>
          <p className="mt-1 text-[13px] text-muted">
            Masukkan kode pesanan dan email yang dipakai saat checkout di
            Lynk.id. Satu kode hanya bisa dipakai satu akun.
          </p>
        </section>

        <div className="hidden pt-1 text-center lg:block">
          <Link
            href="/masukan"
            className="tekan inline-flex min-h-[44px] items-center justify-center text-[14px] font-semibold text-primary underline underline-offset-4"
          >
            Kirim testimoni atau saran
          </Link>
        </div>
      </div>

      <div className="space-y-4 px-5 pt-4 lg:px-0 lg:pt-0">
        <section className="rounded-card bg-card p-5 shadow-card">
          <p className="text-[12px] text-muted">Masuk sebagai</p>
          <div className="mt-1 flex items-start justify-between gap-3">
            <p className="min-w-0 truncate text-[15px] font-semibold">
              {user.email}
            </p>
            <span
              className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-semibold ${
                premium ? "bg-amber-soft text-ink" : "bg-missed text-muted"
              }`}
            >
              {premium ? "Premium" : "Gratis"}
            </span>
          </div>
          <div className="mt-4 space-y-2">
            <SignOutButton />
            {admin && (
              <Link
                href="/admin"
                className="tekan inline-flex min-h-11 w-full items-center justify-center rounded-row border border-line bg-card px-4 text-[15px] font-semibold text-primary hover:bg-bg"
              >
                Buka panel admin
              </Link>
            )}
          </div>
        </section>

        {premium ? (
          <section className="rounded-card bg-primary-dark p-5 text-white">
            <h2 className="text-[16px] font-extrabold">
              Akses Premium aktif
            </h2>
            <p className="mt-1 text-[13px] text-muted-on-dark">
              Kode pembelian sudah terhubung ke akun ini.
            </p>
          </section>
        ) : (
          <>
            <KlaimForm emailAwal={user.email ?? ""} />
            {lynkUrl && (
              <a
                href={lynkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tekan flex min-h-[44px] w-full items-center justify-center rounded-full bg-amber px-5 py-3 text-[15px] font-bold text-ink shadow-row hover:opacity-90"
              >
                Beli akses di Lynk
              </a>
            )}
          </>
        )}

        <section className="rounded-card bg-card p-5 shadow-card">
          <KeteranganPremium />
        </section>

        <section className="rounded-card bg-card p-5 shadow-card lg:hidden">
          <h2 className="text-[15px] font-extrabold">Cara klaim</h2>
          <p className="mt-1 text-[13px] text-muted">
            Masukkan kode pesanan dan email yang dipakai saat checkout di
            Lynk.id. Satu kode hanya bisa dipakai satu akun.
          </p>
        </section>

        <div className="pt-1 text-center lg:hidden">
          <Link
            href="/masukan"
            className="tekan inline-flex min-h-[44px] items-center justify-center text-[14px] font-semibold text-primary underline underline-offset-4"
          >
            Kirim testimoni atau saran
          </Link>
        </div>

        <TautanLegal className="justify-center pb-2" />
      </div>
    </div>
  );
}
