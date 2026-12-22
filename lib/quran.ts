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
