"use client";

import {
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";

type Ukuran = "kecil" | "sedang" | "besar";

const KUNCI = "quran-ukuran-arab";
const PENDENGAR = "quran-ukuran-berubah";

const PILIHAN: { id: Ukuran; label: string }[] = [
  { id: "kecil", label: "Kecil" },
  { id: "sedang", label: "Sedang" },
  { id: "besar", label: "Besar" },
];

const UKURAN: Record<Ukuran, string> = {
  kecil: "clamp(20px, 5.5vw, 24px)",
  sedang: "clamp(24px, 6.5vw, 30px)",
  besar: "clamp(28px, 7.5vw, 36px)",
};

function langganan(callback: () => void) {
  const tangani = () => callback();
  window.addEventListener("storage", tangani);
  window.addEventListener(PENDENGAR, tangani);
  return () => {
    window.removeEventListener("storage", tangani);
    window.removeEventListener(PENDENGAR, tangani);
  };
}

function ambilUkuran(): Ukuran {
  try {
    const tersimpan = window.localStorage.getItem(KUNCI);
    if (PILIHAN.some((item) => item.id === tersimpan)) {
      return tersimpan as Ukuran;
    }
  } catch {
    return "sedang";
  }
  return "sedang";
}

function simpanUkuran(nilai: Ukuran) {
  try {
    window.localStorage.setItem(KUNCI, nilai);
    window.dispatchEvent(new Event(PENDENGAR));
  } catch {
    return;
  }
}

type Props = {
  nomor: number;
  children: ReactNode;
};

export default function LembarQuran({ nomor, children }: Props) {
  const ukuran = useSyncExternalStore<Ukuran>(
    langganan,
    ambilUkuran,
    () => "sedang"
  );

  function pilih(nilai: Ukuran) {
    simpanUkuran(nilai);
  }

  return (
    <article
      aria-label={`Halaman ${nomor}`}
      className="rounded-card bg-card p-5 shadow-card"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <p className="text-[12px] font-semibold text-muted">
          Ukuran huruf Arab
        </p>
        <div
          role="group"
          aria-label="Pilih ukuran huruf Arab"
          className="flex items-center gap-1 rounded-full bg-bg p-1"
        >
          {PILIHAN.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={ukuran === item.id}
              onClick={() => pilih(item.id)}
              className={`min-h-11 rounded-full px-3 text-[12px] transition-colors ${
                ukuran === item.id
                  ? "bg-white font-extrabold text-primary-dark shadow-row"
                  : "font-semibold text-muted hover:text-ink"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <div
        style={{ "--ukuran-arab": UKURAN[ukuran] } as CSSProperties}
        className="min-w-0"
      >
        {children}
      </div>
    </article>
  );
}
