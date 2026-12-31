import { TOTAL_HALAMAN } from "./quran.ts";

export const SHOLAT = [
  { kunci: "subuh", nama: "Subuh" },
  { kunci: "dzuhur", nama: "Dzuhur" },
  { kunci: "ashar", nama: "Ashar" },
  { kunci: "maghrib", nama: "Maghrib" },
  { kunci: "isya", nama: "Isya" },
] as const;

export type KunciSholat = (typeof SHOLAT)[number]["kunci"];
export type KunciPrayer = KunciSholat | "tarawih";
export const TOTAL_IBADAH = SHOLAT.length + 3;

export const KONDISI = [
  { kunci: "haid", nama: "Haid" },
  { kunci: "sakit", nama: "Sakit" },
] as const;

export type KondisiHari = (typeof KONDISI)[number]["kunci"];

export function normalisasiKondisi(nilai: unknown): KondisiHari | null {
  return nilai === "haid" || nilai === "sakit" ? nilai : null;
}

export type JenisKelamin = "laki" | "perempuan";

export function normalisasiJenisKelamin(nilai: unknown): JenisKelamin | null {
  return nilai === "laki" || nilai === "perempuan" ? nilai : null;
}

export const KEBIASAAN = [
  { kunci: "tahajud", nama: "Tahajud", keterangan: "Minimal 2 rakaat, kelipatan 2" },
  { kunci: "dhuha", nama: "Dhuha", keterangan: "Umumnya 2 sampai 12 rakaat" },
  { kunci: "rawatib", nama: "Rawatib", keterangan: "Sunnah sebelum dan sesudah sholat fardhu" },
  { kunci: "dzikir_pagi", nama: "Dzikir pagi", keterangan: "Setelah Subuh" },
  { kunci: "dzikir_petang", nama: "Dzikir petang", keterangan: "Setelah Ashar" },
  { kunci: "sedekah", nama: "Sedekah", keterangan: "Berapa pun, sesuai kemampuan" },
] as const;

export type KunciKebiasaan = (typeof KEBIASAAN)[number]["kunci"];
export const KUNCI_KEBIASAAN = new Set<string>(KEBIASAAN.map((k) => k.kunci));

export type CatatanHarian = {
  prayers: Record<KunciPrayer, boolean>;
  fasting: boolean;
  tilawah_pages: number;
  note: string;
  extras: Record<string, boolean>;
  condition: KondisiHari | null;
};

export const CATATAN_KOSONG: CatatanHarian = {
  prayers: {
    subuh: false,
    dzuhur: false,
    ashar: false,
    maghrib: false,
    isya: false,
    tarawih: false,
  },
  fasting: false,
  tilawah_pages: 0,
  note: "",
  extras: {},
  condition: null,
};

function sebagaiObjek(nilai: unknown): Record<string, unknown> {
  return typeof nilai === "object" && nilai !== null
    ? (nilai as Record<string, unknown>)
    : {};
}

export function halamanTilawah(nilai: unknown): number {
  return typeof nilai === "number" && Number.isFinite(nilai)
    ? Math.min(Math.max(Math.trunc(nilai), 0), 9999)
    : 0;
}

export function jumlahTilawah(
  baris: { tilawah_pages?: unknown }[]
): number {
  return baris.reduce(
    (total, item) => total + halamanTilawah(item.tilawah_pages),
    0
  );
}

export function normalisasiCatatan(
  nilai: unknown,
  bolehHaid = true
): CatatanHarian {
  const data = sebagaiObjek(nilai);
  const kondisi = normalisasiKondisi(data.condition);
  const condition = bolehHaid || kondisi !== "haid" ? kondisi : null;
  const haid = condition === "haid";
  const doaMentah = sebagaiObjek(data.prayers);
  const extrasMentah = sebagaiObjek(data.extras);
  const prayers = {} as Record<KunciPrayer, boolean>;

  for (const { kunci } of SHOLAT) {
    prayers[kunci] = !haid && doaMentah[kunci] === true;
  }
  prayers.tarawih =
    !haid && (doaMentah.tarawih === true || extrasMentah.tarawih === true);

  const extras: Record<string, boolean> = {};
  for (const [k, v] of Object.entries(extrasMentah)) {
    if (v === true && KUNCI_KEBIASAAN.has(k)) extras[k] = true;
  }

  return {
    prayers,
    fasting: !haid && data.fasting === true,
    tilawah_pages: halamanTilawah(data.tilawah_pages),
    note: typeof data.note === "string" ? data.note.slice(0, 2000) : "",
    extras,
    condition,
  };
}

export function normalisasiKebiasaan(nilai: unknown): KunciKebiasaan[] {
  if (!Array.isArray(nilai)) return [];
  const hasil: KunciKebiasaan[] = [];
  for (const v of nilai) {
    if (
      typeof v === "string" &&
      KUNCI_KEBIASAAN.has(v) &&
      !hasil.includes(v as KunciKebiasaan)
    ) {
      hasil.push(v as KunciKebiasaan);
    }
  }
  return hasil;
}

export type PengaturanPremium = {
  khatam_target_date: string;
  khatam_total_pages: number;
};

export function normalisasiPengaturan(
  nilai: unknown,
  bawaanTanggal: string
): PengaturanPremium {
  const data = sebagaiObjek(nilai);
  const tanggal =
    typeof data.khatam_target_date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(data.khatam_target_date)
      ? data.khatam_target_date
      : bawaanTanggal;
  return {
    khatam_target_date: tanggal,
    khatam_total_pages: TOTAL_HALAMAN,
  };
}

export function jumlahSholat(catatan: CatatanHarian): number {
  return SHOLAT.filter(({ kunci }) => catatan.prayers[kunci]).length;
}

export function jumlahSelesai(catatan: CatatanHarian): number {
  return (
    jumlahSholat(catatan) +
    (catatan.fasting ? 1 : 0) +
    (catatan.tilawah_pages > 0 ? 1 : 0) +
    (catatan.prayers.tarawih ? 1 : 0)
  );
}

export function adaAktivitas(catatan: CatatanHarian): boolean {
  return jumlahSelesai(catatan) > 0;
}
