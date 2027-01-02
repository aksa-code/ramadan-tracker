"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import KolomSandi from "@/components/kolom-sandi";
import Logo from "@/components/logo";
import TautanLegal from "@/components/tautan-legal";
import type { JenisKelamin } from "@/lib/ibadah";
import { createClient } from "@/lib/supabase/client";

type Mode = "masuk" | "daftar" | "lupa";
type Status = "idle" | "loading" | "reset-terkirim" | "error";

const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SANDI_MIN = 6;
const LUPA_SANDI_AKTIF = process.env.NEXT_PUBLIC_LUPA_SANDI === "1";

async function catatLogin(email: string, sukses: boolean) {
  try {
    await fetch("/api/aktivitas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jenis: "login", email, sukses }),
      keepalive: true,
    });
  } catch {
    // Gagal mencatat log tidak boleh menghalangi login.
  }
}

function lengkapiEmail(nilai: string) {
  const bersih = nilai.trim();
  if (!bersih || bersih.includes("@")) return bersih;
  return `${bersih}@gmail.com`;
}

function pesanGagal(
  error: { code?: string; status?: number; message: string },
  bawaan: string
) {
  const teks = `${error.code ?? ""} ${error.message}`.toLowerCase();
  if (
    error.status === 429 ||
    teks.includes("rate limit") ||
    teks.includes("too many")
  ) {
    return "Terlalu banyak percobaan. Tunggu beberapa saat, lalu coba lagi.";
  }
  if (
    teks.includes("invalid login credentials") ||
    teks.includes("invalid_credentials")
  ) {
    return "Email atau kata sandi salah.";
  }
  if (
    teks.includes("email not confirmed") ||
    teks.includes("email_not_confirmed")
  ) {
    return "Email belum diverifikasi. Cek kotak masukmu, lalu klik tautan verifikasi.";
  }
  if (teks.includes("weak password") || teks.includes("weak_password")) {
    return `Kata sandi terlalu lemah. Pakai minimal ${SANDI_MIN} karakter.`;
  }
  if (
    teks.includes("already registered") ||
    teks.includes("user_already_exists")
  ) {
    return "Email ini sudah terdaftar. Silakan masuk.";
  }
  if (
    teks.includes("signups not allowed") ||
    teks.includes("signup_disabled")
  ) {
    return "Pendaftaran akun baru sedang dinonaktifkan. Coba email yang sudah terdaftar.";
  }
  if (teks.includes("smtp") || teks.includes("error sending")) {
    return "Server email gagal mengirim pesan. Coba lagi nanti.";
  }
  return bawaan;
}

export default function LoginForm({ galatTautanAwal }: { galatTautanAwal: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("masuk");
  const [email, setEmail] = useState("");
  const [sandi, setSandi] = useState("");
  const [jenisKelamin, setJenisKelamin] = useState<JenisKelamin | "">("");
  const [status, setStatus] = useState<Status>("idle");
  const [pesanError, setPesanError] = useState("");
  const [galatTautan, setGalatTautan] = useState(galatTautanAwal);
  const inputEmailRef = useRef<HTMLInputElement>(null);

  function tambahGmail() {
    const dasar = email.trim();
    if (dasar.length > 0) setEmail(`${dasar}@gmail.com`);
    inputEmailRef.current?.focus();
  }

  function gantiMode(baru: Mode) {
    setMode(baru);
    setStatus("idle");
    setPesanError("");
    setGalatTautan(false);
    setSandi("");
    setJenisKelamin("");
  }

  async function kirim(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGalatTautan(false);
    const emailBersih = lengkapiEmail(email);

    if (!POLA_EMAIL.test(emailBersih)) {
      setPesanError(
        "Masukkan email yang benar, misalnya nama atau nama@gmail.com."
      );
      setStatus("error");
      return;
    }

    if (mode === "masuk" && sandi.length === 0) {
      setPesanError("Masukkan kata sandi.");
      setStatus("error");
      return;
    }
    if (mode === "daftar" && sandi.length < SANDI_MIN) {
      setPesanError(`Kata sandi minimal ${SANDI_MIN} karakter.`);
      setStatus("error");
      return;
    }
    if (mode === "daftar" && !jenisKelamin) {
      setPesanError("Pilih jenis kelamin dulu.");
      setStatus("error");
      return;
    }

    setPesanError("");
    setStatus("loading");
    const supabase = createClient();

    if (mode === "lupa") {
      const { error } = await supabase.auth.resetPasswordForEmail(emailBersih, {
        redirectTo: `${window.location.origin}/auth/reset`,
      });
      if (error) {
        setPesanError(pesanGagal(error, "Tautan gagal dikirim. Coba lagi."));
        setStatus("error");
        return;
      }
      setStatus("reset-terkirim");
      return;
    }

    if (mode === "masuk") {
      const { error } = await supabase.auth.signInWithPassword({
        email: emailBersih,
        password: sandi,
      });
      if (error) {
        void catatLogin(emailBersih, false);
        setPesanError(pesanGagal(error, "Gagal masuk. Coba lagi."));
        setStatus("error");
        return;
      }
      await catatLogin(emailBersih, true);
      router.replace("/hari-ini");
      router.refresh();
      return;
    }

    if (mode === "daftar") {
      const { data, error } = await supabase.auth.signUp({
        email: emailBersih,
        password: sandi,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: { gender: jenisKelamin },
        },
      });
      if (error) {
        setPesanError(pesanGagal(error, "Gagal mendaftar. Coba lagi."));
        setStatus("error");
        return;
      }
      if (data.session) {
        await catatLogin(emailBersih, true);
        router.replace("/hari-ini");
        router.refresh();
        return;
      }
      setPesanError(
        data.user?.identities?.length === 0
          ? "Email ini sudah terdaftar. Silakan masuk."
          : "Pendaftaran belum selesai. Coba masuk atau hubungi admin."
      );
      setStatus("error");
    }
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
              Satu tempat tenang untuk menjaga sholat 5 waktu, tarawih, puasa,
              tilawah, dan catatan harian sepanjang Ramadan.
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
              {status === "reset-terkirim" ? (
                <div role="status">
                  <h2 className="text-[16px] font-extrabold">Cek emailmu</h2>
                  <p className="mt-1 text-[13px] text-muted">
                    Kalau{" "}
                    <strong className="break-all font-semibold text-ink">
                      {lengkapiEmail(email)}
                    </strong>{" "}
                    terdaftar, tautan untuk membuat kata sandi baru sudah
                    dikirim. Buka tautan itu, lalu atur kata sandi barumu.
                  </p>
                  <button
                    type="button"
                    onClick={() => gantiMode("masuk")}
                    className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full border border-line px-4 text-[14px] font-semibold text-ink transition-colors hover:bg-bg"
                  >
                    Kembali ke halaman masuk
                  </button>
                </div>
              ) : (
                <>
                  <h2 className="text-[16px] font-extrabold">
                    {mode === "masuk"
                      ? "Masuk ke akunmu"
                      : mode === "daftar"
                        ? "Buat akun baru"
                        : "Atur ulang kata sandi"}
                  </h2>
                  {mode === "lupa" && (
                    <p className="mt-1 text-[13px] text-muted">
                      Masukkan email akunmu. Kami kirim tautan untuk membuat
                      kata sandi baru.
                    </p>
                  )}
                  {galatTautan && (
                    <p
                      role="alert"
                      className="mt-3 rounded-row bg-danger-soft px-3 py-2 text-[13px] font-semibold text-danger"
                    >
                      Tautan sudah kedaluwarsa atau pernah dipakai. Silakan
                      masuk lagi.
                    </p>
                  )}
                  <form onSubmit={kirim} noValidate className="mt-4">
                    <label
                      htmlFor="email"
                      className="text-[13px] font-semibold text-muted"
                    >
                      Alamat email
                    </label>
                    <div className="relative mt-2">
                      <input
                        ref={inputEmailRef}
                        id="email"
                        name="email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        autoCapitalize="none"
                        spellCheck={false}
                        required
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        aria-invalid={status === "error" ? true : undefined}
                        aria-describedby={
                          status === "error"
                            ? "form-error email-domain"
                            : "email-domain"
                        }
                        className={`min-h-12 w-full rounded-row border border-control bg-card pl-3 text-[16px] text-ink ${
                          email.includes("@") ? "pr-3" : "pr-28"
                        }`}
                      />
                      {!email.includes("@") && (
                        <button
                          type="button"
                          onClick={tambahGmail}
                          aria-label="Tambahkan @gmail.com"
                          className="tekan absolute inset-y-0.5 right-0.5 flex select-none items-center rounded-[14px] bg-primary px-3 text-[14px] font-semibold text-white hover:bg-primary-dark"
                        >
                          @gmail.com
                        </button>
                      )}
                      <p id="email-domain" className="sr-only">
                        Tanpa domain, @gmail.com ditambahkan otomatis.
                      </p>
                    </div>

                    {mode === "daftar" && (
                      <fieldset
                        className="mt-4"
                        aria-describedby={
                          status === "error" && !jenisKelamin
                            ? "form-error gender-bantuan"
                            : "gender-bantuan"
                        }
                      >
                        <legend className="text-[13px] font-semibold text-muted">
                          Jenis kelamin
                        </legend>
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          {(
                            [
                              ["laki", "Laki-laki"],
                              ["perempuan", "Perempuan"],
                            ] as const
                          ).map(([kode, label]) => (
                            <button
                              key={kode}
                              type="button"
                              aria-pressed={jenisKelamin === kode}
                              onClick={() => setJenisKelamin(kode)}
                              className={`tekan min-h-11 rounded-full border px-3 text-[14px] font-semibold ${
                                jenisKelamin === kode
                                  ? "border-primary bg-primary text-white"
                                  : "border-control bg-card text-muted hover:border-primary"
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                        <p id="gender-bantuan" className="mt-2 text-[12px] text-muted">
                          Pilihan haid hanya ditampilkan untuk profil perempuan.
                        </p>
                      </fieldset>
                    )}

                    {mode !== "lupa" && (
                      <>
                        <label
                          htmlFor="sandi"
                          className="mt-4 block text-[13px] font-semibold text-muted"
                        >
                          Kata sandi
                        </label>
                        <KolomSandi
                          key={mode}
                          id="sandi"
                          name="sandi"
                          autoComplete={
                            mode === "daftar"
                              ? "new-password"
                              : "current-password"
                          }
                          value={sandi}
                          onChange={setSandi}
                          invalid={status === "error"}
                          describedBy={
                            status === "error" ? "form-error" : "sandi-bantuan"
                          }
                          className="mt-2"
                        />
                        <p
                          id="sandi-bantuan"
                          className="mt-2 text-[12px] text-muted"
                        >
                          {mode === "daftar"
                            ? `Minimal ${SANDI_MIN} karakter.`
                            : "Kata sandi akunmu."}
                        </p>
                        {mode === "masuk" && LUPA_SANDI_AKTIF && (
                          <div className="mt-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() => gantiMode("lupa")}
                              className="inline-flex min-h-11 items-center text-[13px] font-semibold text-primary underline decoration-primary/30 underline-offset-4"
                            >
                              Lupa kata sandi?
                            </button>
                          </div>
                        )}
                      </>
                    )}

                    <button
                      type="submit"
                      disabled={status === "loading"}
                      className="tekan mt-5 inline-flex min-h-[52px] w-full items-center justify-center rounded-full bg-primary px-5 text-[16px] font-bold text-white hover:bg-primary-dark disabled:opacity-60"
                    >
                      {status === "loading"
                        ? mode === "lupa"
                          ? "Mengirim..."
                          : "Memproses..."
                        : mode === "lupa"
                          ? "Kirim tautan"
                          : mode === "masuk"
                            ? "Masuk"
                            : "Daftar"}
                    </button>

                    {status === "error" && (
                      <p
                        id="form-error"
                        role="alert"
                        className="mt-3 text-[13px] font-semibold text-danger"
                      >
                        {pesanError}
                      </p>
                    )}
                  </form>

                  {mode === "lupa" ? (
                    <p className="mt-4 text-[13px] text-muted">
                      Ingat kata sandimu?{" "}
                      <button
                        type="button"
                        onClick={() => gantiMode("masuk")}
                        className="tekan min-h-11 font-semibold text-primary underline decoration-primary/30 underline-offset-4"
                      >
                        Masuk
                      </button>
                    </p>
                  ) : (
                    <p className="mt-4 text-[13px] text-muted">
                      {mode === "masuk"
                        ? "Belum punya akun? "
                        : "Sudah punya akun? "}
                      <button
                        type="button"
                        onClick={() =>
                          gantiMode(mode === "masuk" ? "daftar" : "masuk")
                        }
                        className="tekan min-h-11 font-semibold text-primary underline decoration-primary/30 underline-offset-4"
                      >
                        {mode === "masuk" ? "Daftar" : "Masuk"}
                      </button>
                    </p>
                  )}
                </>
              )}
            </section>

            <section className="rounded-card bg-card p-5 shadow-card">
              <h2 className="text-[15px] font-extrabold">Gratis untuk mulai</h2>
              <p className="mt-1 text-[13px] text-muted">
                Catat sholat, tarawih, puasa, dan tilawah tanpa biaya.
              </p>
            </section>

            <TautanLegal className="mt-4 justify-center" />
          </div>
        </div>
      </div>
    </main>
  );
}
