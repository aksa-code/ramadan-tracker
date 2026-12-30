"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { kirimMasukan } from "./actions";

export default function MasukanForm() {
  const router = useRouter();
  const [jenis, setJenis] = useState<"testimoni" | "saran">("testimoni");
  const [nilai, setNilai] = useState<number | null>(null);
  const [pesan, setPesan] = useState("");
  const [bolehDipublikasikan, setBolehDipublikasikan] = useState(false);
  const [namaTampil, setNamaTampil] = useState("");
  const [sedangKirim, setSedangKirim] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; teks: string } | null>(
    null
  );

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (sedangKirim) return;
    setSedangKirim(true);
    setStatus(null);

    let hasil: Awaited<ReturnType<typeof kirimMasukan>>;
    try {
      hasil = await kirimMasukan({
        jenis,
        nilai,
        pesan,
        bolehDipublikasikan,
        namaTampil,
      });
    } catch {
      setSedangKirim(false);
      setStatus({ ok: false, teks: "Belum terkirim. Coba lagi beberapa saat lagi." });
      return;
    }

    if (hasil.ok) {
      setStatus({
        ok: true,
        teks:
          jenis === "testimoni"
            ? "Terima kasih, testimonimu sudah kami terima."
            : "Terima kasih, saranmu sudah kami terima.",
      });
      window.setTimeout(() => router.replace("/hari-ini"), 1200);
    } else {
      setSedangKirim(false);
      setStatus({ ok: false, teks: hasil.pesan });
    }
  }

  return (
    <>
      {status?.ok && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-4 top-4 z-50 flex justify-center"
        >
          <p className="notif-muncul max-w-sm rounded-card bg-primary-dark px-4 py-3 text-center text-[14px] font-semibold text-white shadow-card">
            {status.teks}
          </p>
        </div>
      )}
      <form onSubmit={onSubmit} className="space-y-4 rounded-card bg-card p-5 shadow-card">
      <div>
        <p className="text-[13px] font-semibold text-ink">Jenis masukan</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(
            [
              ["testimoni", "Testimoni"],
              ["saran", "Saran"],
            ] as const
          ).map(([kode, label]) => (
            <button
              key={kode}
              type="button"
              aria-pressed={jenis === kode}
              onClick={() => setJenis(kode)}
              className={`tekan min-h-[44px] rounded-[16px] border px-3 text-[14px] font-semibold ${
                jenis === kode
                  ? "border-primary bg-primary text-white"
                  : "border-line bg-bg text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-[13px] font-semibold text-ink">
          Penilaian (opsional)
        </p>
        <div className="mt-2 flex gap-2">
          {[1, 2, 3, 4, 5].map((angka) => {
            const aktif = nilai !== null && angka <= nilai;
            return (
              <button
                key={angka}
                type="button"
                aria-label={`Beri nilai ${angka} dari 5`}
                aria-pressed={nilai === angka}
                onClick={() => setNilai(nilai === angka ? null : angka)}
                className={`tekan flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[12px] border text-[16px] font-bold ${
                  aktif
                    ? "border-amber bg-amber text-ink"
                    : "border-line bg-bg text-muted"
                }`}
              >
                ★
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label htmlFor="masukan-pesan" className="block text-[13px] font-semibold text-ink">
          Pesan
        </label>
        <textarea
          id="masukan-pesan"
          value={pesan}
          onChange={(e) => setPesan(e.target.value)}
          rows={4}
          minLength={10}
          maxLength={600}
          required
          placeholder="Tulis pengalaman atau saranmu di sini (10–600 karakter)..."
          className="mt-1.5 w-full rounded-[16px] border border-control bg-white px-3.5 py-2.5 text-[15px] text-ink placeholder:text-muted focus:border-primary focus:outline-none"
        />
      </div>

      <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-[14px] text-ink">
        <input
          type="checkbox"
          checked={bolehDipublikasikan}
          onChange={(e) => setBolehDipublikasikan(e.target.checked)}
          className="h-5 w-5 accent-primary"
        />
        <span>Boleh dikutip sebagai testimoni</span>
      </label>

      {bolehDipublikasikan && (
        <div>
          <label htmlFor="masukan-nama" className="block text-[13px] font-semibold text-ink">
            Nama yang ditampilkan (opsional)
          </label>
          <input
            id="masukan-nama"
            type="text"
            value={namaTampil}
            onChange={(e) => setNamaTampil(e.target.value)}
            maxLength={40}
            placeholder="Maksimal 40 karakter"
            className="mt-1.5 min-h-[44px] w-full rounded-[16px] border border-control bg-white px-3.5 py-2 text-[15px] text-ink placeholder:text-muted focus:border-primary focus:outline-none"
          />
        </div>
      )}

      <p className="text-[12px] leading-relaxed text-muted">
        Pesanmu hanya dibaca pembuat aplikasi. Jika kamu mencentang izin,
        kutipannya boleh dipakai dengan nama yang kamu tulis.
      </p>

      {status && !status.ok && (
        <p role="alert" className="text-[13px] font-medium text-danger">
          {status.teks}
        </p>
      )}

      <button
        type="submit"
        disabled={sedangKirim}
        className="tekan flex min-h-[52px] w-full items-center justify-center rounded-full bg-primary-dark px-5 py-3 text-[15px] font-bold text-white hover:opacity-90 disabled:opacity-60"
      >
        {status?.ok ? "Terkirim" : sedangKirim ? "Mengirim..." : "Kirim masukan"}
      </button>
    </form>
    </>
  );
}
