"use client";

import { useState } from "react";
import type { LaporanPdfData } from "@/lib/laporan-pdf";

type Status = "idle" | "menyiapkan" | "selesai" | "gagal";

export default function TombolUnduhPdf({ data }: { data: LaporanPdfData }) {
  const [status, setStatus] = useState<Status>("idle");
  const menyiapkan = status === "menyiapkan";

  async function unduh() {
    if (menyiapkan) return;
    setStatus("menyiapkan");

    try {
      const { buatPdfLaporan } = await import("@/lib/laporan-pdf");
      const dokumen = buatPdfLaporan(data);
      dokumen.save(`laporan-ibadah-${data.dibuat}.pdf`);
      setStatus("selesai");
    } catch {
      setStatus("gagal");
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={unduh}
        disabled={menyiapkan}
        aria-busy={menyiapkan}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-amber px-6 text-[15px] font-extrabold text-ink transition-colors hover:bg-amber-soft focus-visible:outline-white active:bg-amber-soft disabled:cursor-not-allowed disabled:opacity-70"
      >
        {menyiapkan ? "Menyiapkan PDF..." : "Download PDF"}
      </button>
      <p
        role="status"
        aria-live="polite"
        className="min-h-4 text-[12px] leading-snug text-muted-on-dark"
      >
        {status === "menyiapkan"
          ? "Menyusun satu halaman A4..."
          : status === "selesai"
            ? "PDF berhasil diunduh."
            : status === "gagal"
              ? "PDF gagal dibuat. Coba lagi."
              : "Satu halaman A4, siap disimpan."}
      </p>
    </div>
  );
}
