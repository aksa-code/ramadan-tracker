"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Status = "idle" | "loading" | "sent" | "error";

const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [pesanError, setPesanError] = useState("");

  async function kirimTautan(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const emailBersih = email.trim();
    if (!POLA_EMAIL.test(emailBersih)) {
      setPesanError("Masukkan email yang benar, misalnya nama@email.com.");
      setStatus("error");
      return;
    }

    setPesanError("");
    setStatus("loading");

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email: emailBersih,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });

    if (error) {
      setPesanError("Tautan gagal dikirim. Periksa alamat email, lalu coba lagi.");
      setStatus("error");
      return;
    }

    setStatus("sent");
  }

  return (
    <main className="mx-auto min-h-dvh w-full max-w-[480px] bg-bg md:max-w-3xl md:px-6 md:py-6 lg:max-w-5xl">
      <header className="rounded-b-[32px] bg-primary-dark px-5 pb-20 pt-10 text-white">
        <div className="flex items-center gap-3">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-primary">
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="size-7 text-amber"
            >
              <defs>
                <mask id="bulan-sabit">
                  <rect width="24" height="24" fill="black" />
                  <circle cx="11.5" cy="12" r="8" fill="white" />
                  <circle cx="14.5" cy="9.5" r="7" fill="black" />
                </mask>
              </defs>
              <rect
                width="24"
                height="24"
                fill="currentColor"
                mask="url(#bulan-sabit)"
              />
            </svg>
          </span>
          <span className="text-[13px] font-semibold text-muted-on-dark">
            Tracker Ibadah
          </span>
        </div>

        <h1 className="mt-6 text-[32px] font-extrabold leading-[1.15] tracking-[-0.02em]">
          Catat ibadahmu, hari demi hari.
        </h1>
      </header>

      <div className="px-5 pb-10">
        <section className="-mt-10 rounded-card bg-card p-5 shadow-card">
          {status === "sent" ? (
            <div role="status">
              <h2 className="text-[16px] font-extrabold">
                Tautan masuk sudah dikirim
              </h2>
              <p className="mt-1 text-[13px] text-muted">
                Buka email di{" "}
                <strong className="break-all font-semibold text-ink">
                  {email.trim()}
                </strong>
                , lalu klik tautannya.
              </p>
              <button
                type="button"
                onClick={() => {
                  setStatus("idle");
                  setPesanError("");
                }}
                className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full border border-line px-4 text-[14px] font-semibold text-ink transition-colors hover:bg-bg"
              >
                Pakai email lain
              </button>
            </div>
          ) : (
            <>
              <h2 className="text-[16px] font-extrabold">Masuk ke akunmu</h2>
              <form onSubmit={kirimTautan} noValidate className="mt-4">
                <label
                  htmlFor="email"
                  className="text-[13px] font-semibold text-muted"
                >
                  Alamat email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  aria-invalid={status === "error" ? true : undefined}
                  aria-describedby={
                    status === "error"
                      ? "email-bantuan email-error"
                      : "email-bantuan"
                  }
                  className="mt-2 min-h-12 w-full rounded-row border border-control bg-card px-3 text-[16px] text-ink"
                />
                <p
                  id="email-bantuan"
                  className="mt-2 text-[12px] text-muted"
                >
                  Kami kirim tautan masuk ke emailmu. Tanpa kata sandi.
                </p>
                <button
                  type="submit"
                  disabled={status === "loading"}
                  className="mt-5 inline-flex min-h-[52px] w-full items-center justify-center rounded-full bg-primary px-5 text-[16px] font-bold text-white transition-colors hover:bg-primary-dark disabled:opacity-60"
                >
                  {status === "loading"
                    ? "Mengirim..."
                    : "Kirim tautan masuk"}
                </button>
                {status === "error" && (
                  <p
                    id="email-error"
                    role="alert"
                    className="mt-3 text-[13px] font-semibold text-danger"
                  >
                    {pesanError}
                  </p>
                )}
              </form>
            </>
          )}
        </section>

        <section className="mt-4 rounded-card bg-card p-5 shadow-card">
          <h2 className="text-[15px] font-extrabold">Gratis untuk mulai</h2>
          <p className="mt-1 text-[13px] text-muted">
            Catat sholat, puasa, dan tilawah tanpa biaya.
          </p>
        </section>
      </div>
    </main>
  );
}
