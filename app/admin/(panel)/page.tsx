import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import {
  ambilLogKeamanan,
  ambilLogLogin,
  ambilMasukan,
  ambilProfil,
} from "../data";
import { KepalaHalaman } from "../ui";

export const metadata: Metadata = { title: "Ringkasan admin" };
export const instant = false;

export default async function AdminRingkasanPage() {
  await connection();
  const [profil, masukan, logLogin, logKeamanan] = await Promise.all([
    ambilProfil(),
    ambilMasukan(),
    ambilLogLogin(),
    ambilLogKeamanan(),
  ]);

  const jumlahPremium = profil.filter((item) => item.is_premium).length;
  const jumlahGratis = profil.length - jumlahPremium;
  const masukanBaru = masukan.filter((item) => item.status === "baru").length;

  const ringkasan = [
    {
      label: "Total akun",
      nilai: profil.length,
      href: "/admin/akun",
      kelas: "bg-card text-ink",
      labelKelas: "text-muted",
      tautan: "Lihat semua akun",
    },
    {
      label: "Premium",
      nilai: jumlahPremium,
      href: "/admin/akun",
      kelas: "bg-primary-dark text-white",
      labelKelas: "text-muted-on-dark",
      tautan: "Lihat akun premium",
    },
    {
      label: "Gratis",
      nilai: jumlahGratis,
      href: "/admin/akun",
      kelas: "bg-card text-ink",
      labelKelas: "text-muted",
      tautan: "Lihat akun gratis",
    },
    {
      label: "Masukan baru",
      nilai: masukanBaru,
      href: "/admin/testimoni",
      kelas: "bg-amber text-ink",
      labelKelas: "text-ink/70",
      tautan: "Lihat testimoni",
    },
    {
      label: "Login tercatat",
      nilai: logLogin.length,
      href: "/admin/riwayat-login",
      kelas: "bg-card text-ink",
      labelKelas: "text-muted",
      tautan: "Lihat riwayat login",
    },
    {
      label: "Kejadian keamanan",
      nilai: logKeamanan.length,
      href: "/admin/keamanan",
      kelas: "bg-card text-ink",
      labelKelas: "text-muted",
      tautan: "Lihat log keamanan",
    },
  ];

  return (
    <>
      <KepalaHalaman
        judul="Ringkasan"
        keterangan="Total data dari seluruh riwayat di database, bukan hanya data terbaru."
      />

      <section
        aria-label="Ringkasan data"
        className="grid grid-cols-2 gap-3 lg:grid-cols-3"
      >
        {ringkasan.map((item) => (
          <div
            key={item.label}
            className={`flex flex-col rounded-card p-4 shadow-card ${item.kelas}`}
          >
            <p className={`text-[12px] ${item.labelKelas}`}>{item.label}</p>
            <p className="mt-1 text-[26px] font-extrabold leading-tight tabular-nums">
              {item.nilai}
            </p>
            <Link
              href={item.href}
              className={`tekan mt-auto inline-flex min-h-11 items-center pt-2 text-[12px] font-semibold underline underline-offset-4 ${
                item.kelas.includes("text-white") ? "text-white" : "text-primary"
              }`}
            >
              {item.tautan}
            </Link>
          </div>
        ))}
      </section>
    </>
  );
}
