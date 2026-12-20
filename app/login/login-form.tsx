"use client";

import { useState } from "react";
import Logo from "@/components/logo";
import { createClient } from "@/lib/supabase/client";

type Status = "idle" | "loading" | "sent" | "error";

const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function pesanGagalKirim(error: {
  code?: string;
  status?: number;
  message: string;
}) {
  const teks = `${error.code ?? ""} ${error.message}`.toLowerCase();
  if (error.status === 429 || teks.includes("rate limit")) {
    return "Terlalu banyak permintaan tautan. Tunggu beberapa saat, lalu coba lagi.";
  }
  if (teks.includes("signups not allowed") || teks.includes("signup_disabled")) {
    return "Pendaftaran akun baru sedang dinonaktifkan. Coba email yang sudah terdaftar.";
  }
  if (teks.includes("smtp") || teks.includes("error sending")) {
    return "Server email gagal mengirim tautan. Hubungi pengelola aplikasi.";
  }
  return "Tautan gagal dikirim. Periksa alamat email, lalu coba lagi.";
}

export default function LoginForm({ galatTautanAwal }: { galatTautanAwal: boolean }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [pesanError, setPesanError] = useState("");
  const [galatTautan, setGalatTautan] = useState(galatTautanAwal);

  async function kirimTautan(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGalatTautan(false);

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
      console.error("signInWithOtp gagal:", error);
      setPesanError(pesanGagalKirim(error));
      setStatus("error");
      return;
    }

    setStatus("sent");
  }

  return (
    <main className="mx-auto min-h-dvh w-full max-w-[1200px] bg-bg md:px-8 lg:flex lg:h-dvh lg:items-center lg:overflow-hidden lg:px-12 lg:py-6">
      <div className="w-full lg:grid lg:grid-cols-2 lg:items-center lg:gap-10">
        <header className="rounded-b-[32px] bg-primary-dark px-5 pb-20 pt-10 text-white lg:flex lg:flex-col lg:justify-between lg:rounded-[32px] lg:p-8 xl:p-10">
        <div className="mx-auto w-full max-w-[520px] lg:mx-0">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="text-[15px] font-bold text-white">
              Jejak Ramadan
            </span>
          </div>

          <h1 className="mt-6 text-[32px] font-extrabold leading-[1.15] tracking-[-0.02em] lg:mt-6 lg:text-[36px]">
            Catat ibadahmu, hari demi hari.
          </h1>
          <p className="mt-2.5 hidden text-[14px] leading-relaxed text-muted-on-dark lg:block">
            Satu tempat tenang untuk menjaga sholat 5 waktu, puasa, tilawah, dan
            catatan harian sepanjang Ramadan.
          </p>

          <div
            aria-hidden="true"
            className="mt-6 hidden rounded-card border border-white/10 bg-arc-track/55 p-4 shadow-card lg:block"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[12px] text-muted-on-dark">
                  Hari ke-12 Ramadan
                </p>
                <p className="mt-0.5 text-[18px] font-extrabold text-white">
                  5/5 sholat tercatat
                </p>
              </div>
              <span className="rounded-full bg-amber px-3 py-1 text-[12px] font-bold text-ink">
                12 hari beruntun
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              {[
                { nama: "Subuh", status: "Sudah dicatat", selesai: true },
                { nama: "Dzuhur", status: "Sudah dicatat", selesai: true },
                { nama: "Ashar", status: "Belum dicatat", selesai: false },
              ].map((item) => (
                <div
                  key={item.nama}
                  className="flex items-center justify-between rounded-row bg-card px-4 py-2.5 text-ink shadow-row"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`size-2.5 rounded-full ${
                        item.selesai
                          ? "bg-amber ring-4 ring-amber-soft"
                          : "bg-dash"
                      }`}
                    />
                    <div>
                      <p className="text-[14px] font-bold leading-tight">
                        {item.nama}
                      </p>
                      <p className="text-[11px] text-muted">{item.status}</p>
                    </div>
                  </div>
                  <span
                    className={`flex size-6 items-center justify-center rounded-full text-[12px] font-bold ${
                      item.selesai
                        ? "bg-primary text-white"
                        : "border border-control"
                    }`}
                  >
                    {item.selesai ? "✓" : ""}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <p className="mt-5 hidden text-[12px] text-muted-on-dark lg:block">
          Ringan, privat, dan tanpa distraksi.
        </p>
      </header>

      <div className="mx-auto w-full max-w-[560px] px-5 pb-10 lg:flex lg:max-w-none lg:items-center lg:justify-center lg:px-0 lg:pb-0">
        <div className="-mt-10 w-full space-y-4 lg:mt-0 lg:max-w-[440px]">
          <section className="rounded-card bg-card p-5 shadow-card lg:p-7">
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
              {galatTautan && (
                <p
                  role="alert"
                  className="mt-3 rounded-row bg-danger-soft px-3 py-2 text-[13px] font-semibold text-danger"
                >
                  Tautan masuk sudah kedaluwarsa atau pernah dipakai.
                  Masukkan email lagi untuk minta tautan baru.
                </p>
              )}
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

          <section className="rounded-card bg-card p-5 shadow-card">
            <h2 className="text-[15px] font-extrabold">Gratis untuk mulai</h2>
            <p className="mt-1 text-[13px] text-muted">
              Catat sholat, puasa, dan tilawah tanpa biaya.
            </p>
          </section>
        </div>
      </div>
      </div>
    </main>
  );
}
