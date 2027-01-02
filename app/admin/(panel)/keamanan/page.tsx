import type { Metadata } from "next";
import { connection } from "next/server";
import { ambilLogKeamanan, LABEL_JENIS, waktu } from "../../data";
import { Badge, Bagian, KartuKosong, KepalaHalaman } from "../../ui";

export const metadata: Metadata = { title: "Log keamanan admin" };
export const instant = false;

export default async function AdminKeamananPage() {
  await connection();
  const logLain = await ambilLogKeamanan();

  return (
    <>
      <KepalaHalaman
        judul="Log keamanan"
        keterangan="Semua kejadian keamanan yang tersimpan di database, bukan hanya yang terbaru."
      />

      <Bagian
        judul="Daftar kejadian"
        keterangan={`${logLain.length} kejadian`}
      >
        {logLain.length === 0 ? (
          <KartuKosong pesan="Belum ada kejadian keamanan yang tercatat." />
        ) : (
          logLain.map((log) => (
            <article
              key={log.id}
              className="rounded-row border border-line bg-bg px-4 py-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[14px] font-semibold">
                  {LABEL_JENIS[log.jenis] ?? log.jenis}
                  {log.detail ? `: ${log.detail}` : ""}
                </p>
                <Badge nada={log.sukses ? "ok" : "danger"}>
                  {log.sukses ? "Berhasil" : "Gagal"}
                </Badge>
              </div>
              <p className="mt-1 text-[12px] text-muted">
                {waktu(log.created_at)}
                {log.email ? ` · ${log.email}` : ""}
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
