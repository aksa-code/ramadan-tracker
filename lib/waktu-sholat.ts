import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from "adhan";
import { geserTanggal } from "./tanggal.ts";

export type SumberLokasi = "perangkat" | "jakarta";

export type Lokasi = {
  lat: number;
  lng: number;
  zona: string;
  sumber: SumberLokasi;
};

export const LOKASI_JAKARTA: Lokasi = {
  lat: -6.2088,
  lng: 106.8456,
  zona: "Asia/Jakarta",
  sumber: "jakarta",
};

export type KunciWaktu =
  | "imsak"
  | "subuh"
  | "dzuhur"
  | "ashar"
  | "maghrib"
  | "isya";

export type AcaraWaktu = {
  kunci: KunciWaktu;
  nama: string;
  waktu: Date;
};

export type WaktuSholat = {
  acara: AcaraWaktu[];
};

const MENIT_IMSAK_SEBELUM_SUBUH = 10;

export function hitungWaktuSholat(
  lokasi: Lokasi,
  tanggal: string
): WaktuSholat {
  const [tahun, bulan, hari] = tanggal.split("-").map(Number);
  const tanggalLokal = new Date(tahun, bulan - 1, hari);
  const parameter = CalculationMethod.Other();
  parameter.fajrAngle = 20;
  parameter.ishaAngle = 18;
  parameter.madhab = Madhab.Shafi;
  const waktu = new PrayerTimes(
    new Coordinates(lokasi.lat, lokasi.lng),
    tanggalLokal,
    parameter
  );
  const imsak = new Date(
    waktu.fajr.getTime() - MENIT_IMSAK_SEBELUM_SUBUH * 60_000
  );

  return {
    acara: [
      { kunci: "imsak", nama: "Imsak", waktu: imsak },
      { kunci: "subuh", nama: "Subuh", waktu: waktu.fajr },
      { kunci: "dzuhur", nama: "Dzuhur", waktu: waktu.dhuhr },
      { kunci: "ashar", nama: "Ashar", waktu: waktu.asr },
      { kunci: "maghrib", nama: "Maghrib", waktu: waktu.maghrib },
      { kunci: "isya", nama: "Isya", waktu: waktu.isha },
    ],
  };
}

export type AcaraBerikutnya = {
  acara: AcaraWaktu;
  besok: boolean;
};

export function acaraBerikutnya(
  waktu: WaktuSholat,
  lokasi: Lokasi,
  tanggal: string,
  sekarang: Date,
  waktuBesok?: WaktuSholat
): AcaraBerikutnya {
  const berikut = waktu.acara.find(
    (acara) => acara.waktu.getTime() > sekarang.getTime()
  );
  if (berikut) return { acara: berikut, besok: false };

  const besok =
    waktuBesok ?? hitungWaktuSholat(lokasi, geserTanggal(tanggal, 1));
  return { acara: besok.acara[0], besok: true };
}

const formatterJam = new Map<string, Intl.DateTimeFormat>();

export function formatJam(waktu: Date, zona: string): string {
  let formatter = formatterJam.get(zona);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZone: zona,
    });
    formatterJam.set(zona, formatter);
  }
  return formatter.format(waktu);
}

export function sisaWaktu(ms: number): string {
  const totalDetik = Math.max(0, Math.floor(ms / 1000));
  const jam = Math.floor(totalDetik / 3600);
  const menit = Math.floor((totalDetik % 3600) / 60);
  if (jam > 0) return `${jam} jam ${menit} menit`;
  if (menit > 0) return `${menit} menit`;
  return "kurang dari 1 menit";
}
