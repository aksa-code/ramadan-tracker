export const ZONA_WAKTU = "Asia/Jakarta";
export const RAMADAN_MULAI = "2027-02-08";
export const DURASI_RAMADAN = 30;
export const LABEL_RAMADAN = "Ramadan 1448 H";

const MS_PER_HARI = 86_400_000;

const formatterTanggal = new Map<string, Intl.DateTimeFormat>();

function formatterTanggalUntuk(zonaWaktu: string): Intl.DateTimeFormat {
  let formatter = formatterTanggal.get(zonaWaktu);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: zonaWaktu,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    formatterTanggal.set(zonaWaktu, formatter);
  }
  return formatter;
}

export function tanggalDiZona(zonaWaktu: string, saat: Date = new Date()): string {
  const bagian = formatterTanggalUntuk(zonaWaktu).formatToParts(saat);

  const ambil = (jenis: string) =>
    bagian.find((item) => item.type === jenis)?.value ?? "";

  return `${ambil("year")}-${ambil("month")}-${ambil("day")}`;
}

export function tanggalHariIni(): string {
  return tanggalDiZona(ZONA_WAKTU);
}

function keTanggalUtc(tanggal: string): number {
  const [tahun, bulan, hari] = tanggal.split("-").map(Number);
  return Date.UTC(tahun, bulan - 1, hari);
}

function dariTanggalUtc(waktu: number): string {
  return new Date(waktu).toISOString().slice(0, 10);
}

export function geserTanggal(tanggal: string, jumlahHari: number): string {
  return dariTanggalUtc(keTanggalUtc(tanggal) + jumlahHari * MS_PER_HARI);
}

export function hariKeRamadan(tanggal: string): number | null {
  const selisih = Math.floor(
    (keTanggalUtc(tanggal) - keTanggalUtc(RAMADAN_MULAI)) / MS_PER_HARI
  );
  const hari = selisih + 1;
  return hari >= 1 && hari <= DURASI_RAMADAN ? hari : null;
}

export function daftarTanggalRamadan(): string[] {
  const mulai = keTanggalUtc(RAMADAN_MULAI);
  return Array.from({ length: DURASI_RAMADAN }, (_, index) =>
    dariTanggalUtc(mulai + index * MS_PER_HARI)
  );
}

export type LabelTanggal = {
  hari: string;
  angka: number;
  bulan: string;
};

export function labelTanggal(tanggal: string): LabelTanggal {
  const waktu = new Date(`${tanggal}T00:00:00Z`);
  return {
    hari: new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      timeZone: "UTC",
    }).format(waktu),
    angka: Number(
      new Intl.DateTimeFormat("en-CA", {
        day: "2-digit",
        timeZone: "UTC",
      }).format(waktu)
    ),
    bulan: new Intl.DateTimeFormat("id-ID", {
      month: "long",
      timeZone: "UTC",
    }).format(waktu),
  };
}

export function hitungStreak(tanggalAktif: string[], mulai: string): number {
  const aktif = new Set(tanggalAktif);
  let jumlah = 0;
  let kursor = mulai;

  while (aktif.has(kursor)) {
    jumlah += 1;
    kursor = geserTanggal(kursor, -1);
  }

  return jumlah;
}

export type TingkatStreak = 0 | 1 | 2 | 3 | 4 | 5;

export function tingkatStreak(streak: number): TingkatStreak {
  const hari = Number.isFinite(streak) ? Math.max(0, Math.trunc(streak)) : 0;
  if (hari >= 30) return 5;
  if (hari >= 21) return 4;
  if (hari >= 14) return 3;
  if (hari >= 7) return 2;
  if (hari >= 1) return 1;
  return 0;
}
