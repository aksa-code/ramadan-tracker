import type { Metadata } from "next";
import { connection } from "next/server";
import { ambilProfil, waktu } from "../../data";
import { Badge, Bagian, KartuKosong, KepalaHalaman } from "../../ui";

export const metadata: Metadata = { title: "Akun admin" };
export const instant = false;

type Profil = Awaited<ReturnType<typeof ambilProfil>>[number];

function DaftarAkun({ daftar, jenis }: { daftar: Profil[]; jenis: string }) {
  if (daftar.length === 0) {
    return <KartuKosong pesan={`Belum ada akun ${jenis}.`} />;
  }

  return daftar.map((item) => (
    <article
      key={item.id}
      className="flex flex-wrap items-center justify-between gap-3 rounded-row border border-line bg-bg px-4 py-3"
    >
      <div className="min-w-0">
        <p className="break-all text-[14px] font-semibold">
          {item.email ?? "(email tidak tersedia)"}
        </p>
        <p className="mt-0.5 text-[12px] text-muted">
          Daftar {waktu(item.created_at)}
        </p>
      </div>
      <Badge nada={item.is_premium ? "amber" : "muted"}>
        {item.is_premium ? "Premium" : "Gratis"}
      </Badge>
    </article>
  ));
}

export default async function AdminAkunPage() {
  await connection();
  const profil = await ambilProfil();

  const premium = profil.filter((item) => item.is_premium);
  const gratis = profil.filter((item) => !item.is_premium);

  return (
    <>
      <KepalaHalaman
        judul="Akun"
        keterangan="Semua akun terdaftar di database, termasuk akun lama dan akun baru."
      />

      <div className="grid items-start gap-4 md:grid-cols-2">
        <Bagian judul="Premium" keterangan={`${premium.length} akun`}>
          <DaftarAkun daftar={premium} jenis="premium" />
        </Bagian>

        <Bagian judul="Gratis" keterangan={`${gratis.length} akun`}>
          <DaftarAkun daftar={gratis} jenis="gratis" />
        </Bagian>
      </div>
    </>
  );
}
