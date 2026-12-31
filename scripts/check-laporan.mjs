import assert from "node:assert/strict";
import { buatPdfLaporan } from "../lib/laporan-pdf.ts";

const SHOLAT = [true, true, false, true, false];

function data(catatan) {
  return {
    label: "Tracker Ramadan",
    judul: "Laporan Ibadah Ramadan 1448 H",
    nama: "pengguna@example.com",
    periode: "2027-02-08 sampai 2027-03-09",
    dibuat: "2026-12-17",
    ringkasan: [
      { label: "Hari ibadah lengkap", nilai: "0/30" },
      { label: "Sholat tercatat", nilai: "90/150" },
      { label: "Hari puasa", nilai: "15" },
      { label: "Total halaman tilawah", nilai: "60 halaman" },
      { label: "Beruntun terpanjang", nilai: "3 hari" },
    ],
    baris: Array.from({ length: 30 }, (_, i) => ({
      hari: "Rabu",
      tanggal: `${i + 1} Februari`,
      sholat: SHOLAT,
      puasa: i % 2 === 0,
      tarawih: i % 3 === 0,
      kondisi: i === 3 ? "haid" : i === 7 ? "sakit" : null,
      tilawah: i % 2 === 0 ? 4 : null,
    })),
    catatan,
  };
}

const panjang = Array.from({ length: 30 }, (_, i) => ({
  tanggal: `Rabu, ${i + 1} Februari`,
  isi: "Catatan harian yang cukup panjang untuk menguji pemotongan teks pada laporan PDF satu halaman. ".repeat(4),
}));

for (const [nama, catatan] of [
  ["catatan panjang", panjang],
  ["tanpa catatan", []],
]) {
  const dokumen = buatPdfLaporan(data(catatan));
  assert.equal(dokumen.getNumberOfPages(), 1, `${nama}: harus satu halaman`);
  assert.ok(dokumen.output("arraybuffer").byteLength > 1000, `${nama}: PDF kosong`);
}

console.log("laporan: ok");
