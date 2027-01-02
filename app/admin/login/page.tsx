import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { bacaSesiAdmin } from "@/lib/admin";
import AdminLoginForm from "./admin-login-form";

export const metadata: Metadata = { title: "Masuk admin" };
export const instant = false;

export default async function AdminLoginPage() {
  await connection();
  if (await bacaSesiAdmin()) redirect("/admin");

  return (
    <main className="mx-auto w-full max-w-[1200px] px-5 py-8 md:px-8 lg:px-12">
      <section className="mx-auto max-w-[440px] overflow-hidden rounded-card bg-card shadow-card">
        <header className="bg-primary-dark px-5 pb-10 pt-6 text-white">
          <p className="text-[13px] text-muted-on-dark">Panel admin</p>
          <h1 className="mt-1 text-[24px] font-extrabold leading-tight tracking-[-0.02em]">
            Masuk ke panel admin
          </h1>
        </header>
        <div className="-mt-5 rounded-card bg-card px-5 pb-6 pt-5">
          <p className="text-[13px] text-muted">
            Pakai email yang terdaftar di ADMIN_EMAILS dan sandi dari
            ADMIN_PASSWORD.
          </p>
          <AdminLoginForm />
          <p className="mt-4 text-[13px] text-muted">
            <Link
              href="/login"
              className="tekan inline-flex min-h-11 items-center font-semibold text-primary underline decoration-primary/30 underline-offset-4"
            >
              Kembali ke halaman masuk
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
