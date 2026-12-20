export const SHOLAT = [
  { kunci: "subuh", nama: "Subuh" },
  { kunci: "dzuhur", nama: "Dzuhur" },
  { kunci: "ashar", nama: "Ashar" },
  { kunci: "maghrib", nama: "Maghrib" },
  { kunci: "isya", nama: "Isya" },
] as const;

export type KunciSholat = (typeof SHOLAT)[number]["kunci"];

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
  prayers: Record<KunciSholat, boolean>;
  fasting: boolean;
  tilawah_pages: number;
  note: string;
  extras: Record<string, boolean>;
};

export const CATATAN_KOSONG: CatatanHarian = {
  prayers: {
    subuh: false,
    dzuhur: false,
    ashar: false,
    maghrib: false,
    isya: false,
  },
  fasting: false,
  tilawah_pages: 0,
  note: "",
  extras: {},
};

function sebagaiObjek(nilai: unknown): Record<string, unknown> {
  return typeof nilai === "object" && nilai !== null
    ? (nilai as Record<string, unknown>)
    : {};
}

export function normalisasiCatatan(nilai: unknown): CatatanHarian {
  const data = sebagaiObjek(nilai);
  const doaMentah = sebagaiObjek(data.prayers);
  const prayers = {} as Record<KunciSholat, boolean>;

  for (const { kunci } of SHOLAT) {
    prayers[kunci] = doaMentah[kunci] === true;
  }

  const halaman =
    typeof data.tilawah_pages === "number" &&
    Number.isFinite(data.tilawah_pages)
      ? Math.trunc(data.tilawah_pages)
      : 0;

  const extrasMentah = sebagaiObjek(data.extras);
  const extras: Record<string, boolean> = {};
  for (const [k, v] of Object.entries(extrasMentah)) {
    if (v === true && KUNCI_KEBIASAAN.has(k)) extras[k] = true;
  }

  return {
    prayers,
    fasting: data.fasting === true,
    tilawah_pages: Math.min(Math.max(halaman, 0), 9999),
    note: typeof data.note === "string" ? data.note.slice(0, 2000) : "",
    extras,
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
  const total =
    typeof data.khatam_total_pages === "number" &&
    Number.isFinite(data.khatam_total_pages)
      ? Math.min(Math.max(Math.trunc(data.khatam_total_pages), 1), 2000)
      : 604;
  return { khatam_target_date: tanggal, khatam_total_pages: total };
}

export function jumlahSholat(catatan: CatatanHarian): number {
  return SHOLAT.filter(({ kunci }) => catatan.prayers[kunci]).length;
}

export function jumlahSelesai(catatan: CatatanHarian): number {
  return (
    jumlahSholat(catatan) +
    (catatan.fasting ? 1 : 0) +
    (catatan.tilawah_pages > 0 ? 1 : 0)
  );
}

export function adaAktivitas(catatan: CatatanHarian): boolean {
  return jumlahSelesai(catatan) > 0;
}
