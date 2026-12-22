"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TUJUAN = [
  { href: "/hari-ini", label: "Hari ini" },
  { href: "/quran", label: "Al-Quran" },
  { href: "/rekap", label: "Rekap" },
  { href: "/klaim", label: "Akses" },
] as const;

export default function NavBawah() {
  const pathname = usePathname();
  const aktif = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <header className="sticky top-0 z-40 hidden border-b border-line bg-card md:block">
        <div className="mx-auto flex min-h-16 w-full max-w-[1200px] items-center justify-between gap-6 px-8 lg:px-12">
          <Link
            href="/hari-ini"
            className="text-[16px] font-extrabold tracking-[-0.02em] text-primary-dark"
          >
            Jejak Ramadan
          </Link>
          <nav aria-label="Navigasi utama">
            <ul className="flex items-center gap-1">
              {TUJUAN.map((tujuan) => {
                const aktifSekarang = aktif(tujuan.href);

                return (
                  <li key={tujuan.href}>
                    <Link
                      href={tujuan.href}
                      aria-current={aktifSekarang ? "page" : undefined}
                      className={`inline-flex min-h-10 items-center rounded-full px-4 text-[13px] transition-colors ${
                        aktifSekarang
                          ? "bg-primary font-extrabold text-white"
                          : "font-semibold text-muted hover:bg-bg hover:text-ink"
                      }`}
                    >
                      {tujuan.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </header>

      <nav
        aria-label="Navigasi utama"
        className="fixed inset-x-0 bottom-0 z-40 md:hidden"
      >
        <div className="w-full rounded-t-3xl bg-card pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_10px_rgba(6,78,50,0.08)]">
          <ul className="grid grid-cols-4">
            {TUJUAN.map((tujuan) => {
              const aktifSekarang = aktif(tujuan.href);

              return (
                <li key={tujuan.href}>
                  <Link
                    href={tujuan.href}
                    aria-current={aktifSekarang ? "page" : undefined}
                    className={`relative flex min-h-14 items-center justify-center text-[13px] transition-colors ${
                      aktifSekarang
                        ? "font-extrabold text-primary-dark"
                        : "font-medium text-muted hover:text-ink"
                    }`}
                  >
                    {aktifSekarang && (
                      <span
                        aria-hidden="true"
                        className="absolute top-2 size-1.5 rounded-full bg-amber"
                      />
                    )}
                    {tujuan.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>
    </>
  );
}
