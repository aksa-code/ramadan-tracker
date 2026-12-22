"use client";

import { useState } from "react";
import { catatHalamanQuran } from "./actions";

type Props = {
  halaman: number;
  awalDitandai: boolean;
  awalJumlah: number;
  awalTerakhir: number;
};

type Status = "idle" | "menyimpan" | "gagal";

export default function PelacakQuran({
  halaman,
  awalDitandai,
  awalJumlah,
  awalTerakhir,
}: Props) {
  const [ditandai, setDitandai] = useState(awalDitandai);
  const [jumlah, setJumlah] = useState(awalJumlah);
  const [terakhir, setTerakhir] = useState(awalTerakhir);
  const [status, setStatus] = useState<Status>("idle");
  const [pesan, setPesan] = useState("");

  async function ubahTanda() {
    const target = !ditandai;
    setStatus("menyimpan");
    setPesan("");

    try {
      const hasil = await catatHalamanQuran(halaman, target);
      if (!hasil.ok) {
        setStatus("gagal");
        setPesan(hasil.pesan);
        return;
      }

      setDitandai(hasil.ditandai);
      setJumlah(hasil.jumlah);
      setTerakhir(hasil.terakhir);
      setStatus("idle");
    } catch {
      setStatus("gagal");
      setPesan("Gagal menyimpan. Coba lagi.");
    }
  }

  return (
    <section
      aria-labelledby="judul-bacaan-hari-ini"
      className="rounded-card bg-card p-5 shadow-card"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="judul-bacaan-hari-ini" className="text-[16px] font-extrabold">
            Bacaan hari ini
          </h2>
          <p className="mt-1 text-[13px] text-muted">
            {jumlah} halaman ditandai
          </p>
          <p className="mt-0.5 text-[12px] text-muted">
            {terakhir > 0
              ? `Halaman terakhir: ${terakhir}`
              : "Belum ada halaman ditandai."}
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
        className={`mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full px-5 text-[15px] font-bold transition-colors disabled:opacity-70 ${
          ditandai
            ? "border border-primary bg-partial text-primary-dark"
            : "bg-primary text-white hover:bg-primary-dark"
        }`}
      >
        {status === "menyimpan"
          ? "Menyimpan..."
          : ditandai
            ? "Batalkan tanda halaman ini"
            : `Tandai halaman ${halaman} selesai`}
      </button>

      {status === "gagal" ? (
        <p role="alert" className="mt-2 text-[12px] text-danger">
          {pesan}
        </p>
      ) : null}

      <p className="mt-2 text-[12px] text-muted">
        Halaman yang ditandai menjadi tilawah hari ini.
      </p>
    </section>
  );
}
