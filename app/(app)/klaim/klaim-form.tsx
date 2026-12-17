"use client";

import { useState } from "react";
import { klaimAkses } from "./actions";

type Status = "idle" | "loading" | "sukses";

export default function KlaimForm({ emailAwal }: { emailAwal: string }) {
  const [kode, setKode] = useState("");
  const [email, setEmail] = useState(emailAwal);
  const [status, setStatus] = useState<Status>("idle");
  const [pesan, setPesan] = useState("");

  async function kirim(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const refId = kode.trim();
    const emailCheckout = email.trim();
    if (!refId || !emailCheckout) {
      setPesan("Isi kode pesanan dan email checkout.");
      return;
    }

    setStatus("loading");
    setPesan("");

    try {
      const hasil = await klaimAkses(refId, emailCheckout);
      if (!hasil.ok) {
        setPesan(hasil.pesan);
        setStatus("idle");
        return;
      }

      setKode("");
      setStatus("sukses");
    } catch {
      setPesan("Terjadi kesalahan. Coba lagi sebentar.");
      setStatus("idle");
    }
  }

  if (status === "sukses") {
    return (
      <section className="rounded-card bg-card p-5 shadow-card">
        <h2 className="text-[16px] font-extrabold">Akses Premium aktif</h2>
        <p className="mt-1 text-[13px] text-muted">
          Kode pembelianmu sudah terhubung ke akun ini.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-card bg-card p-5 shadow-card">
      <h2 className="text-[16px] font-extrabold">Klaim akses kamu</h2>
      <p className="mt-1 text-[13px] text-muted">
        Masukkan kode pesanan dan email yang dipakai saat checkout di Lynk.id.
      </p>

      <form onSubmit={kirim} className="mt-4 space-y-4" noValidate>
        <div>
          <label htmlFor="kode" className="text-[13px] font-semibold text-muted">
            Kode pesanan
          </label>
          <input
            id="kode"
            name="kode"
            type="text"
            value={kode}
            onChange={(event) => setKode(event.target.value)}
            maxLength={120}
            autoComplete="off"
            spellCheck={false}
            aria-invalid={pesan ? true : undefined}
            aria-describedby={pesan ? "klaim-error" : undefined}
            className="mt-2 min-h-12 w-full rounded-row border border-control bg-card px-3 text-[16px] text-ink"
          />
        </div>
        <div>
          <label htmlFor="email-checkout" className="text-[13px] font-semibold text-muted">
            Email saat checkout di Lynk
          </label>
          <input
            id="email-checkout"
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            spellCheck={false}
            aria-invalid={pesan ? true : undefined}
            aria-describedby={pesan ? "klaim-error" : undefined}
            className="mt-2 min-h-12 w-full rounded-row border border-control bg-card px-3 text-[16px] text-ink"
          />
        </div>
        <button
          type="submit"
          disabled={status === "loading"}
          className="inline-flex min-h-[52px] w-full items-center justify-center rounded-full bg-primary px-5 text-[16px] font-bold text-white transition-colors hover:bg-primary-dark disabled:opacity-60"
        >
          {status === "loading" ? "Mengklaim..." : "Klaim akses"}
        </button>
        {pesan && (
          <p id="klaim-error" role="alert" className="text-[13px] font-semibold text-danger">
            {pesan}
          </p>
        )}
      </form>
    </section>
  );
}
