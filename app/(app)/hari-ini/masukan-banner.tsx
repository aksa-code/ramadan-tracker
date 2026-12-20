"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";

const SNOOZE_KEY = "masukan_tunda_sampai";
const TUJUH_HARI_MS = 7 * 24 * 60 * 60 * 1000;

function subscribeKosong() {
  return () => {};
}

function cekBolehTampil(): boolean {
  try {
    const nilai = localStorage.getItem(SNOOZE_KEY);
    const sampai = nilai ? Number(nilai) : 0;
    return !Number.isFinite(sampai) || Date.now() >= sampai;
  } catch {
    return true;
  }
}

export default function MasukanBanner() {
  const bolehDariStorage = useSyncExternalStore(
    subscribeKosong,
    cekBolehTampil,
    () => false
  );
  const [ditundaLokal, setDitundaLokal] = useState(false);

  if (!bolehDariStorage || ditundaLokal) return null;

  function tunda() {
    try {
      localStorage.setItem(SNOOZE_KEY, String(Date.now() + TUJUH_HARI_MS));
    } catch {
      // abaikan jika penyimpanan lokal tidak tersedia
    }
    setDitundaLokal(true);
  }

  return (
    <section className="mx-5 mt-4 rounded-card bg-card p-5 shadow-card">
      <p className="text-[15px] font-bold text-ink">
        Bagaimana pengalamanmu sejauh ini?
      </p>
      <div className="mt-3 flex items-center gap-2">
        <Link
          href="/masukan"
          className="flex min-h-[44px] flex-1 items-center justify-center rounded-full bg-primary-dark px-4 text-[14px] font-bold text-white transition-opacity hover:opacity-90"
        >
          Kirim masukan
        </Link>
        <button
          type="button"
          onClick={tunda}
          className="flex min-h-[44px] items-center justify-center rounded-full border border-line px-4 text-[14px] font-semibold text-muted"
        >
          Nanti
        </button>
      </div>
    </section>
  );
}
