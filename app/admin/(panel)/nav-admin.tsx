"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const MENU = [
  { href: "/admin", label: "Ringkasan" },
  { href: "/admin/riwayat-login", label: "Login" },
  { href: "/admin/keamanan", label: "Keamanan" },
  { href: "/admin/testimoni", label: "Testimoni" },
  { href: "/admin/akun", label: "Akun" },
] as const;

export default function NavAdmin() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Bagian panel admin"
      className="mt-5 flex gap-2 overflow-x-auto pb-1 lg:mt-8 lg:flex-col lg:overflow-visible lg:pb-0"
    >
      {MENU.map((item) => {
        const aktif = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={aktif ? "page" : undefined}
            className={`tekan inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-[13px] lg:rounded-row lg:px-3 ${
              aktif
                ? "bg-white font-extrabold text-primary-dark"
                : "font-semibold text-white hover:bg-arc-track"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
