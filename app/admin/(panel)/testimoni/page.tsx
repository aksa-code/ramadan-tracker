import type { Metadata } from "next";
import { connection } from "next/server";
import { ambilMasukan, ambilProfil, LABEL_STATUS, waktu } from "../../data";
import { Badge, Bagian, KartuKosong, KepalaHalaman } from "../../ui";
import TombolModerasi from "../../tombol-moderasi";

export const metadata: Metadata = { title: "Testimoni admin" };
export const instant = false;

export default async function AdminTestimoniPage() {
  await connection();
  const [masukan, profil] = await Promise.all([ambilMasukan(), ambilProfil()]);

  const emailProfil = new Map(
    profil.map((item) => [item.id, item.email ?? "-"])
  );

  return (
    <>
      <KepalaHalaman
        judul="Testimoni & saran"
        keterangan="Semua testimoni dan saran yang pernah dikirim pengguna, dari data lama sampai baru."
      />

      <Bagian
        judul="Daftar masukan"
        keterangan={`${masukan.length} masukan`}
      >
        {masukan.length === 0 ? (
          <KartuKosong pesan="Belum ada testimoni atau saran yang dikirim." />
        ) : (
          masukan.map((item) => (
            <article
              key={item.id}
              className="rounded-row border border-line bg-bg px-4 py-4"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge nada="amber">
                  {item.jenis === "testimoni" ? "Testimoni" : "Saran"}
                </Badge>
                <Badge
                  nada={
                    item.status === "disetujui"
                      ? "ok"
                      : item.status === "ditolak"
                        ? "danger"
                        : "muted"
                  }
                >
                  {LABEL_STATUS[item.status] ?? item.status}
                </Badge>
                {item.nilai !== null && (
                  <span
                    aria-label={`Penilaian ${item.nilai} dari 5`}
                    className="text-[13px] font-semibold text-ink"
                  >
                    {item.nilai}/5
                  </span>
                )}
              </div>

              <p className="mt-3 whitespace-pre-wrap break-words text-[14px] leading-relaxed text-ink">
                {item.pesan}
              </p>

              <p className="mt-2 break-all text-[12px] text-muted">
                {item.boleh_dipublikasikan
                  ? `Boleh dikutip sebagai ${item.nama_tampil || "(tanpa nama)"}`
                  : "Tidak boleh dikutip"}
                {" · "}
                {emailProfil.get(item.user_id) ?? "akun tidak ditemukan"}
                {" · "}
                {waktu(item.created_at)}
              </p>

              <TombolModerasi id={item.id} />
            </article>
          ))
        )}
      </Bagian>
    </>
  );
}
