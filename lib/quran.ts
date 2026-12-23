export const TOTAL_HALAMAN = 604;

export type AyatQuran = {
  kunci: string;
  surah: number;
  nomor: number;
  arab: string;
  terjemahan: string;
};

export type HalamanQuran = {
  nomor: number;
  juz: number;
  ayat: AyatQuran[];
};

export type SurahQuran = {
  id: number;
  nama: string;
  namaArab: string;
  arti: string;
  mulaiHalaman: number;
  bismillah: boolean;
};

const DIGIT_ARAB = "٠١٢٣٤٥٦٧٨٩";

export function parseHalaman(nilai: unknown): number | null {
  const mentah = Array.isArray(nilai) ? nilai[0] : nilai;
  if (typeof mentah !== "string" && typeof mentah !== "number") return null;
  const teks = String(mentah).trim();
  if (!/^\d+$/.test(teks)) return null;
  const nomor = Number(teks);
  return nomor >= 1 && nomor <= TOTAL_HALAMAN ? nomor : null;
}

export function bersihkanTerjemahan(html: string): string {
  return html
    .replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function keAngkaArab(nilai: number): string {
  return String(Math.trunc(Math.abs(nilai))).replace(
    /\d/g,
    (digit) => DIGIT_ARAB[Number(digit)]
  );
}

export function hitungTilawahSetelahTanda(
  tilawahLama: number,
  jumlahSebelum: number,
  jumlahSesudah: number
): number {
  const lama = Math.max(0, Math.trunc(tilawahLama) || 0);
  const sebelum = Math.max(0, Math.trunc(jumlahSebelum) || 0);
  const sesudah = Math.max(0, Math.trunc(jumlahSesudah) || 0);
  const selisih = sesudah - sebelum;
  return selisih === 0
    ? Math.min(lama, 9999)
    : Math.min(Math.max(0, lama + selisih), 9999);
}

export function halamanSetelahTerakhir(terakhir: number): number {
  const nomor = Number.isFinite(terakhir) ? Math.trunc(terakhir) : 0;
  if (nomor <= 0) return 1;
  return Math.min(TOTAL_HALAMAN, nomor + 1);
}

export function rencanaTandaHalaman(
  halamanHariIni: number[],
  tilawahBaru: number,
  terakhir: number
): { tambah: number[]; hapus: number[] } {
  const halaman = [...new Set(halamanHariIni)].filter(
    (n) => Number.isInteger(n) && n >= 1 && n <= TOTAL_HALAMAN
  );
  const target = Number.isFinite(tilawahBaru)
    ? Math.max(0, Math.trunc(tilawahBaru))
    : 0;
  const selisih = target - halaman.length;

  if (selisih === 0) return { tambah: [], hapus: [] };
  if (selisih < 0) {
    return {
      tambah: [],
      hapus: halaman.sort((a, b) => b - a).slice(0, -selisih),
    };
  }

  const batas = Number.isFinite(terakhir)
    ? Math.min(Math.max(Math.trunc(terakhir), 0), TOTAL_HALAMAN)
    : 0;
  const banyak = Math.min(selisih, TOTAL_HALAMAN - batas);
  return {
    tambah: Array.from({ length: banyak }, (_, i) => batas + i + 1),
    hapus: [],
  };
}

export function rencanaSinkronQuran(
  logs: { log_date: string; tilawah_pages: number }[],
  reads: { read_date: string; page: number }[]
): { read_date: string; page: number }[] {
  const target = new Map<string, number>();
  for (const log of logs) {
    const tanggal = typeof log.log_date === "string" ? log.log_date : "";
    const nilai = Number.isFinite(log.tilawah_pages)
      ? Math.min(Math.max(Math.trunc(log.tilawah_pages), 0), 9999)
      : 0;
    if (tanggal && nilai > 0) target.set(tanggal, (target.get(tanggal) ?? 0) + nilai);
  }

  const perTanggal = new Map<string, number[]>();
  let maks = 0;
  for (const baca of reads) {
    const tanggal = typeof baca.read_date === "string" ? baca.read_date : "";
    const halaman = Number(baca.page);
    if (!tanggal || !Number.isInteger(halaman) || halaman < 1 || halaman > TOTAL_HALAMAN) continue;
    const daftar = perTanggal.get(tanggal) ?? [];
    daftar.push(halaman);
    perTanggal.set(tanggal, daftar);
    if (halaman > maks) maks = halaman;
  }

  const tambah: { read_date: string; page: number }[] = [];
  for (const tanggal of [...target.keys()].sort()) {
    const daftar = perTanggal.get(tanggal) ?? [];
    const ada = new Set(daftar).size;
    const perlu = Math.min(target.get(tanggal) ?? 0, TOTAL_HALAMAN);
    let kurang = perlu - ada;
    while (kurang > 0 && maks < TOTAL_HALAMAN) {
      maks += 1;
      tambah.push({ read_date: tanggal, page: maks });
      kurang -= 1;
    }
  }
  return tambah;
}
