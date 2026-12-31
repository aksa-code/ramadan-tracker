import type { StatusHari } from "./rekap.ts";

export type SelStory = {
  tanggal: string;
  hari: string;
  angka: number;
  status: StatusHari;
};

export type DataStory = {
  tanggal: string;
  hari: string;
  angka: number;
  bulan: string;
  dalamRamadan: boolean;
  hariKe: number | null;
  status: StatusHari;
  sholat: number;
  puasa: boolean;
  tarawih: boolean;
  haid: boolean;
  tilawah: number;
  streak: number;
  deret: SelStory[];
};

export function labelStatusStory(status: StatusHari): string {
  switch (status) {
    case "penuh":
      return "Penuh";
    case "sebagian":
      return "Sebagian";
    case "haid":
      return "Haid";
    case "sakit":
      return "Sakit";
    case "kosong":
      return "Kosong";
  }
}

export function deskripsiStatusStory(status: StatusHari): string {
  switch (status) {
    case "penuh":
      return "Semua ibadah tercatat";
    case "sebagian":
      return "Sebagian ibadah tercatat";
    case "haid":
      return "Sholat, puasa & tarawih tidak wajib";
    case "sakit":
      return "Catat ibadah yang mampu";
    case "kosong":
      return "Belum ada catatan hari ini";
  }
}

export function labelSholatStory({
  sholat,
  haid,
}: Pick<DataStory, "sholat" | "haid">): string {
  return haid ? "-" : `${sholat}/5`;
}

export function labelPuasaStory({
  puasa,
  haid,
}: Pick<DataStory, "puasa" | "haid">): string {
  if (haid) return "-";
  return puasa ? "Sudah" : "Belum";
}

export function labelTarawihStory({
  tarawih,
  haid,
}: Pick<DataStory, "tarawih" | "haid">): string {
  if (haid) return "-";
  return tarawih ? "Sudah" : "Belum";
}

export function hariTercatatStory(deret: readonly SelStory[]): number {
  return deret.filter((item) => item.status !== "kosong").length;
}
