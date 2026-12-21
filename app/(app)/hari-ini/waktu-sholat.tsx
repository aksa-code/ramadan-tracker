"use client";

import {
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import {
  LOKASI_JAKARTA,
  acaraBerikutnya,
  formatJam,
  hitungWaktuSholat,
  sisaWaktu,
  type Lokasi,
} from "@/lib/waktu-sholat";
import { geserTanggal, tanggalDiZona } from "@/lib/tanggal";

const KUNCI_LOKASI = "jejak-ramadan:lokasi";

function zonaPerangkat(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Jakarta";
}

function bacaLokasiTersimpan(): Lokasi | null {
  try {
    const mentah = localStorage.getItem(KUNCI_LOKASI);
    if (!mentah) return null;
    const data = JSON.parse(mentah) as Partial<Lokasi>;
    if (
      typeof data.lat === "number" &&
      typeof data.lng === "number" &&
      typeof data.zona === "string"
    ) {
      return {
        lat: data.lat,
        lng: data.lng,
        zona: data.zona,
        sumber: "perangkat",
      };
    }
  } catch {
    return null;
  }
  return null;
}

function simpanLokasi(lokasi: Lokasi) {
  try {
    localStorage.setItem(
      KUNCI_LOKASI,
      JSON.stringify({ lat: lokasi.lat, lng: lokasi.lng, zona: lokasi.zona })
    );
  } catch {
    return;
  }
}

function mulaiLokasi(aturLokasi: Dispatch<SetStateAction<Lokasi | null>>) {
  const tersimpan = bacaLokasiTersimpan();
  if (tersimpan) aturLokasi(tersimpan);

  if (typeof navigator === "undefined" || !navigator.geolocation) {
    aturLokasi((sebelumnya) => sebelumnya ?? LOKASI_JAKARTA);
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (posisi) => {
      const baru: Lokasi = {
        lat: posisi.coords.latitude,
        lng: posisi.coords.longitude,
        zona: zonaPerangkat(),
        sumber: "perangkat",
      };
      simpanLokasi(baru);
      aturLokasi(baru);
    },
    () => aturLokasi((sebelumnya) => sebelumnya ?? LOKASI_JAKARTA),
    { timeout: 8000, maximumAge: 1800000 }
  );
}

export default function WaktuSholat() {
  const [lokasi, setLokasi] = useState<Lokasi | null>(null);
  const [sekarang, setSekarang] = useState<Date | null>(null);
  const [tampilSemua, setTampilSemua] = useState(false);

  useEffect(() => {
    const awal = setTimeout(() => setSekarang(new Date()), 0);
    const id = setInterval(() => setSekarang(new Date()), 10000);
    return () => {
      clearTimeout(awal);
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    mulaiLokasi(setLokasi);
  }, []);

  const tanggal =
    lokasi && sekarang ? tanggalDiZona(lokasi.zona, sekarang) : "";

  const waktu = useMemo(() => {
    if (!lokasi || !tanggal) return null;
    try {
      return {
        hariIni: hitungWaktuSholat(lokasi, tanggal),
        besok: hitungWaktuSholat(lokasi, geserTanggal(tanggal, 1)),
      };
    } catch {
      return null;
    }
  }, [lokasi, tanggal]);

  const tampil = (() => {
    if (!lokasi || !waktu || !sekarang) return null;
    try {
      return {
        lokasi,
        waktu: waktu.hariIni,
        sekarang,
        berikut: acaraBerikutnya(
          waktu.hariIni,
          lokasi,
          tanggal,
          sekarang,
          waktu.besok
        ),
      };
    } catch {
      return null;
    }
  })();

  const galat = Boolean(lokasi && tanggal && !tampil);

  return (
    <section className="rounded-card bg-card p-5 shadow-card">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[16px] font-extrabold">Waktu sholat</h2>
        {lokasi && (
          <p className="text-[12px] text-muted">
            {lokasi.sumber === "perangkat" ? "Sesuai lokasimu" : "Jakarta"}
          </p>
        )}
      </div>

      {!tampil ? (
        <p className="mt-3 text-[13px] text-muted">
          {galat ? (
            <>
              Waktu sholat belum bisa dihitung.{" "}
              <button
                type="button"
                onClick={() => mulaiLokasi(setLokasi)}
                className="min-h-11 font-semibold text-primary underline decoration-primary/30 underline-offset-4"
              >
                Coba lagi
              </button>
            </>
          ) : (
            "Menghitung waktu sholat..."
          )}
        </p>
      ) : (
        <>
          <div className="mt-3 flex items-center justify-between gap-3 rounded-row bg-bg px-3 py-3">
            <span className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="size-2 rounded-full bg-amber"
              />
              <span className="text-[14px] font-extrabold">
                {tampil.berikut.acara.nama}
              </span>
              {tampil.berikut.acara.kunci === "imsak" && (
                <span className="text-[11px] text-muted">akhir sahur</span>
              )}
            </span>
            <span className="text-[14px] font-extrabold tabular-nums">
              {formatJam(tampil.berikut.acara.waktu, tampil.lokasi.zona)}
            </span>
          </div>

          <p className="mt-2 text-[12px] text-muted">
            {tampil.berikut.acara.kunci === "imsak"
              ? `Sahur berakhir${
                  tampil.berikut.besok ? " besok" : ""
                } dalam ${sisaWaktu(
                  tampil.berikut.acara.waktu.getTime() -
                    tampil.sekarang.getTime()
                )}.`
              : `Berikutnya${
                  tampil.berikut.besok ? " besok" : ""
                } dalam ${sisaWaktu(
                  tampil.berikut.acara.waktu.getTime() -
                    tampil.sekarang.getTime()
                )}.`}
          </p>

          <button
            type="button"
            aria-expanded={tampilSemua}
            onClick={() => setTampilSemua((v) => !v)}
            className="mt-2 min-h-11 text-[13px] font-semibold text-primary underline decoration-primary/30 underline-offset-4"
          >
            {tampilSemua ? "Sembunyikan" : "Lihat selengkapnya"}
          </button>

          {tampilSemua && (
            <ul className="mt-1 divide-y divide-line">
              {tampil.waktu.acara.map((acara) => {
                const aktif = tampil.berikut.acara.kunci === acara.kunci;
                return (
                  <li
                    key={acara.kunci}
                    className="flex items-center justify-between gap-3 py-2"
                  >
                    <span className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={`size-2 rounded-full ${
                          aktif ? "bg-amber" : "bg-line"
                        }`}
                      />
                      <span
                        className={`text-[14px] ${
                          aktif ? "font-extrabold" : "font-semibold"
                        }`}
                      >
                        {acara.nama}
                      </span>
                      {acara.kunci === "imsak" && (
                        <span className="text-[11px] text-muted">
                          akhir sahur
                        </span>
                      )}
                    </span>
                    <span
                      className={`text-[14px] tabular-nums ${
                        aktif ? "font-extrabold" : "font-semibold"
                      }`}
                    >
                      {formatJam(acara.waktu, tampil.lokasi.zona)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}

          {tampil.lokasi.sumber === "jakarta" && (
            <p className="mt-2 text-[12px] text-muted">
              Lokasi perangkat tidak aktif, memakai Jakarta.{" "}
              <button
                type="button"
                onClick={() => mulaiLokasi(setLokasi)}
                className="min-h-11 font-semibold text-primary underline decoration-primary/30 underline-offset-4"
              >
                Coba lagi
              </button>
            </p>
          )}
        </>
      )}
    </section>
  );
}
