"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Logo from "@/components/logo";
import { createClient } from "@/lib/supabase/client";

const SANDI_MIN = 6;

export default function AturSandiForm() {
  const router = useRouter();
  const [sandi, setSandi] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [pesanError, setPesanError] = useState("");

  async function simpan(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (sandi.length < SANDI_MIN) {
      setPesanError(`Kata sandi minimal ${SANDI_MIN} karakter.`);
      setStatus("error");
      return;
    }

    setPesanError("");
    setStatus("loading");
    const { error } = await createClient().auth.updateUser({ password: sandi });

    if (error) {
      const teks = `${error.code ?? ""} ${error.message}`.toLowerCase();
      setPesanError(
        teks.includes("weak password") || teks.includes("weak_password")
          ? `Kata sandi terlalu lemah. Pakai minimal ${SANDI_MIN} karakter.`
          : "Kata sandi gagal disimpan. Coba lagi."
      );
      setStatus("error");
      return;
    }

    router.replace("/hari-ini");
    router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[1200px] items-center justify-center bg-bg px-5 py-10">
      <section className="w-full max-w-[440px] rounded-card bg-card p-5 shadow-card lg:p-7">
        <div className="flex items-center gap-3">
          <Logo />
          <span className="text-[15px] font-bold text-primary-dark">
            Jejak Ramadan
          </span>
        </div>

        <h1 className="mt-5 text-[20px] font-extrabold">Atur kata sandi baru</h1>
        <p className="mt-1 text-[13px] text-muted">
          Masukkan kata sandi baru untuk akunmu.
        </p>

        <form onSubmit={simpan} noValidate className="mt-4">
          <label
            htmlFor="sandi-baru"
            className="text-[13px] font-semibold text-muted"
          >
            Kata sandi baru
          </label>
          <input
            id="sandi-baru"
            name="sandi-baru"
            type="password"
            autoComplete="new-password"
            required
            value={sandi}
            onChange={(event) => setSandi(event.target.value)}
            aria-invalid={status === "error" ? true : undefined}
            aria-describedby={
              status === "error" ? "sandi-error" : "sandi-bantuan"
            }
            className="mt-2 min-h-12 w-full rounded-row border border-control bg-card px-3 text-[16px] text-ink"
          />
          <p id="sandi-bantuan" className="mt-2 text-[12px] text-muted">
            Minimal {SANDI_MIN} karakter.
          </p>
          <button
            type="submit"
            disabled={status === "loading"}
            className="mt-5 inline-flex min-h-[52px] w-full items-center justify-center rounded-full bg-primary px-5 text-[16px] font-bold text-white transition-colors hover:bg-primary-dark disabled:opacity-60"
          >
            {status === "loading" ? "Menyimpan..." : "Simpan kata sandi"}
          </button>
          {status === "error" && (
            <p
              id="sandi-error"
              role="alert"
              className="mt-3 text-[13px] font-semibold text-danger"
            >
              {pesanError}
            </p>
          )}
        </form>
      </section>
    </main>
  );
}
