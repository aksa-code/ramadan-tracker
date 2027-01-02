import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { bacaSesiAdmin } from "@/lib/admin";
import { keluarAdmin } from "../actions";
import NavAdmin from "./nav-admin";

export const instant = false;

export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const sesi = await bacaSesiAdmin();
  if (!sesi) redirect("/admin/login");

  return (
    <div className="mx-auto w-full max-w-[1360px] lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-6 lg:px-6 lg:py-6">
      <aside className="rounded-b-[32px] bg-primary-dark px-5 pb-5 pt-6 text-white lg:sticky lg:top-6 lg:flex lg:h-[calc(100dvh-3rem)] lg:flex-col lg:rounded-[28px]">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[15px] font-extrabold tracking-[-0.01em]">
              Jejak Ramadan
            </p>
            <p className="text-[12px] text-muted-on-dark">Panel admin</p>
          </div>
          <form action={keluarAdmin} className="lg:hidden">
            <button
              type="submit"
              className="tekan inline-flex min-h-11 items-center justify-center rounded-full border border-white/40 px-4 text-[13px] font-semibold text-white hover:bg-white/10"
            >
              Keluar
            </button>
          </form>
        </div>

        <NavAdmin />

        <div className="mt-5 hidden lg:mt-auto lg:block">
          <p className="text-[12px] text-muted-on-dark">Masuk sebagai</p>
          <p className="mt-0.5 break-all text-[13px] font-semibold">
            {sesi.email}
          </p>
          <div className="mt-3 space-y-2">
            <Link
              href="/hari-ini"
              className="tekan inline-flex min-h-11 w-full items-center justify-center rounded-row border border-white/30 px-3 text-[13px] font-semibold text-white hover:bg-white/10"
            >
              Kembali ke aplikasi
            </Link>
            <form action={keluarAdmin}>
              <button
                type="submit"
                className="tekan inline-flex min-h-11 w-full items-center justify-center rounded-row border border-white/30 px-3 text-[13px] font-semibold text-white hover:bg-white/10"
              >
                Keluar
              </button>
            </form>
          </div>
        </div>

        <div className="mt-4 text-center lg:hidden">
          <Link
            href="/hari-ini"
            className="tekan inline-flex min-h-11 items-center text-[12px] font-semibold text-muted-on-dark underline underline-offset-4"
          >
            Kembali ke aplikasi
          </Link>
        </div>
      </aside>

      <main className="min-w-0 space-y-4 px-5 pb-12 pt-4 md:px-0 lg:pt-0">
        {children}
      </main>
    </div>
  );
}
