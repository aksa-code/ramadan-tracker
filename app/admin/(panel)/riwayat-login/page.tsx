import type { Metadata } from "next";
import { connection } from "next/server";
import { ambilLogLogin, waktu } from "../../data";
import { Badge, Bagian, KartuKosong, KepalaHalaman } from "../../ui";

export const metadata: Metadata = { title: "Riwayat login admin" };
export const instant = false;

export default async function AdminLoginPage() {
  await connection();
  const logLogin = await ambilLogLogin();

  const berhasil = logLogin.filter((log) => log.sukses).length;
  const gagal = logLogin.length - berhasil;

  return (
    <>
      <KepalaHalaman
        judul="Riwayat login"
        keterangan="Semua percobaan login yang tersimpan di database, dari yang lama sampai terbaru."
      />

      <Bagian
        judul="Daftar login"
        keterangan={`${logLogin.length} percobaan · ${berhasil} berhasil · ${gagal} gagal`}
      >
        {logLogin.length === 0 ? (
          <KartuKosong pesan="Belum ada percobaan login yang tercatat." />
        ) : (
          logLogin.map((log) => (
            <article
              key={log.id}
              className="rounded-row border border-line bg-bg px-4 py-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="min-w-0 break-all text-[14px] font-semibold">
                  {log.email ?? "(email tidak terbaca)"}
                </p>
                <Badge nada={log.sukses ? "ok" : "danger"}>
                  {log.sukses ? "Berhasil" : "Gagal"}
                </Badge>
              </div>
              <p className="mt-1 text-[12px] text-muted">
                {waktu(log.created_at)}
                {log.ip ? ` · IP ${log.ip}` : ""}
              </p>
              {log.user_agent && (
                <p className="mt-1 break-all text-[11px] text-muted">
                  {log.user_agent}
                </p>
              )}
            </article>
          ))
        )}
      </Bagian>
    </>
  );
}
