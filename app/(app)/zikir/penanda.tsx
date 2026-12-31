"use client";

import { useState } from "react";
import { tandaiZikir } from "./actions";
import type { WaktuZikir } from "@/lib/zikir";

type Props = {
  waktu: WaktuZikir;
  awalDitandai: boolean;
};

export default function PenandaZikir({ waktu, awalDitandai }: Props) {
  const [ditandai, setDitandai] = useState(awalDitandai);
  const [status, setStatus] = useState<"idle" | "menyimpan" | "gagal">("idle");
  const [pesan, setPesan] = useState("");
  const nama = waktu === "pagi" ? "pagi" : "petang";

  async function ubahTanda() {
    const target = !ditandai;
    setStatus("menyimpan");
    setPesan("");

    try {
      const hasil = await tandaiZikir(waktu, target);
      if (!hasil.ok) {
        setStatus("gagal");
        setPesan(hasil.pesan);
        return;
      }

      setDitandai(hasil.ditandai);
      setStatus("idle");
    } catch {
      setStatus("gagal");
      setPesan("Gagal menyimpan. Coba lagi.");
    }
  }

  return (
    <section
      aria-labelledby="judul-zikir-hari-ini"
      className="rounded-card bg-card p-5 shadow-card"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="judul-zikir-hari-ini" className="text-[16px] font-extrabold">
            Zikir hari ini
          </h2>
          <p className="mt-1 text-[13px] text-muted">
            {ditandai
              ? `Zikir ${nama} sudah ditandai.`
              : `Belum ditandai untuk ${nama} ini.`}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-amber-soft px-2.5 py-1 text-[11px] font-bold text-ink">
          Premium
        </span>
      </div>

      <button
        type="button"
        aria-pressed={ditandai}
        onClick={ubahTanda}
        disabled={status === "menyimpan"}
        className={`tekan mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full px-5 text-[15px] font-bold disabled:opacity-70 ${
          ditandai
            ? "border border-primary bg-partial text-primary-dark"
            : "bg-primary text-white hover:bg-primary-dark"
        }`}
      >
        {status === "menyimpan"
          ? "Menyimpan..."
          : ditandai
            ? `Batalkan tanda zikir ${nama}`
            : `Tandai zikir ${nama} selesai`}
      </button>

      {status === "gagal" ? (
        <p role="alert" className="mt-2 text-[12px] text-danger">
          {pesan}
        </p>
      ) : null}

      <p className="mt-2 text-[12px] text-muted">
        Tanda ini masuk ke kebiasaan harianmu.
      </p>
    </section>
  );
}
