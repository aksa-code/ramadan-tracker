"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TUJUAN = [
  { href: "/hari-ini", label: "Hari ini" },
  { href: "/rekap", label: "Rekap" },
  { href: "/klaim", label: "Akses" },
] as const;

export default function NavBawah() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-40"
    >
      <div className="mx-auto w-full max-w-[480px] rounded-t-3xl bg-card pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_10px_rgba(6,78,50,0.08)] md:max-w-3xl md:rounded-t-[28px] lg:max-w-5xl">
        <ul className="grid grid-cols-3">
          {TUJUAN.map((tujuan) => {
            const aktif =
              pathname === tujuan.href ||
              pathname.startsWith(`${tujuan.href}/`);

            return (
              <li key={tujuan.href}>
                <Link
                  href={tujuan.href}
                  aria-current={aktif ? "page" : undefined}
                  className={`relative flex min-h-14 items-center justify-center text-[13px] transition-colors ${
                    aktif
                      ? "font-extrabold text-primary-dark"
                      : "font-medium text-muted hover:text-ink"
                  }`}
                >
                  {aktif && (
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
  );
}
