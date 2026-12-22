import { cacheLife } from "next/cache";
import {
  TOTAL_HALAMAN,
  bersihkanTerjemahan,
  type HalamanQuran,
  type SurahQuran,
} from "./quran";

const API = "https://api.quran.com/api/v4";
const OPSI_CACHE = {
  cache: "force-cache" as const,
  next: { revalidate: false as const },
};

type ChaptersResponse = {
  chapters?: Array<{
    id: number;
    name_simple: string;
    name_arabic: string;
    bismillah_pre: boolean;
    pages: [number, number];
    translated_name?: { name?: string };
  }>;
};

type PageResponse = {
  verses?: Array<{
    verse_key: string;
    verse_number: number;
    text_uthmani: string;
    juz_number: number;
    translations?: Array<{ text?: string }>;
  }>;
};

export async function ambilDaftarSurah(): Promise<SurahQuran[]> {
  "use cache";
  cacheLife("max");

  const res = await fetch(`${API}/chapters?language=id`, OPSI_CACHE);
  if (!res.ok) throw new Error(`Gagal memuat daftar surah: ${res.status}`);

  const data = (await res.json()) as ChaptersResponse;
  return (data.chapters ?? []).map((surah) => ({
    id: surah.id,
    nama: surah.name_simple,
    namaArab: surah.name_arabic,
    arti: surah.translated_name?.name ?? "",
    mulaiHalaman: surah.pages?.[0] ?? 1,
    bismillah: surah.bismillah_pre === true,
  }));
}

export async function ambilHalamanQuran(nomor: number): Promise<HalamanQuran> {
  "use cache";
  cacheLife("max");

  const halaman = Math.min(Math.max(Math.trunc(nomor), 1), TOTAL_HALAMAN);
  const res = await fetch(
    `${API}/verses/by_page/${halaman}?fields=text_uthmani&translations=33`,
    OPSI_CACHE
  );
  if (!res.ok) {
    throw new Error(`Gagal memuat halaman ${halaman}: ${res.status}`);
  }

  const data = (await res.json()) as PageResponse;
  const ayat = (data.verses ?? []).map((baris) => {
    const [surah, nomorAyat] = baris.verse_key.split(":").map(Number);
    return {
      kunci: baris.verse_key,
      surah,
      nomor: nomorAyat || baris.verse_number,
      arab: (baris.text_uthmani ?? "").trim(),
      terjemahan: bersihkanTerjemahan(baris.translations?.[0]?.text ?? ""),
    };
  });

  return {
    nomor: halaman,
    juz: data.verses?.[0]?.juz_number ?? 0,
    ayat,
  };
}
