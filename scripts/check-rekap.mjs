import assert from "node:assert/strict";
import {
  TOTAL_IBADAH,
  jumlahTilawah,
  normalisasiCatatan,
} from "../lib/ibadah.ts";
import {
  bandingkanHari,
  hitungMingguan,
  kekuranganHari,
  ringkasanHarian,
  ringkasanLaporan,
  statusHari,
} from "../lib/rekap.ts";
import {
  deskripsiStatusStory,
  hariTercatatStory,
  labelPuasaStory,
  labelSholatStory,
  labelStatusStory,
  labelTarawihStory,
} from "../lib/story.ts";

const SHOLAT = ["subuh", "dzuhur", "ashar", "maghrib", "isya"];

function catatan(ubah = {}) {
  return {
    prayers: {
      subuh: false,
      dzuhur: false,
      ashar: false,
      maghrib: false,
      isya: false,
      tarawih: false,
      ...(ubah.prayers ?? {}),
    },
    fasting: ubah.fasting ?? false,
    tilawah_pages: ubah.tilawah_pages ?? 0,
    note: ubah.note ?? "",
    extras: ubah.extras ?? {},
    condition: ubah.condition ?? null,
  };
}

function log(tanggal, ubah = {}) {
  return { tanggal, catatan: catatan(ubah) };
}

function sholatSemua(nilai) {
  return Object.fromEntries(SHOLAT.map((kunci) => [kunci, nilai]));
}

function geser(tanggal, jumlah) {
  const [tahun, bulan, hari] = tanggal.split("-").map(Number);
  const waktu = Date.UTC(tahun, bulan - 1, hari) + jumlah * 86_400_000;
  return new Date(waktu).toISOString().slice(0, 10);
}

function deretTujuh(hariIni, offsetAwal) {
  return Array.from({ length: 7 }, (_, i) => geser(hariIni, offsetAwal + i));
}

const HARI_INI = "2026-12-31";
assert.equal(TOTAL_IBADAH, 8);
assert.equal(
  jumlahTilawah([
    { tilawah_pages: 2 },
    { tilawah_pages: 2 },
    { tilawah_pages: -4 },
    { tilawah_pages: "9" },
    {},
  ]),
  4
);
assert.equal(statusHari(undefined), "kosong");
assert.equal(statusHari(null), "kosong");
assert.equal(statusHari(log(HARI_INI)), "kosong");
assert.equal(statusHari(log(HARI_INI, { prayers: { subuh: true } })), "sebagian");
assert.equal(
  statusHari(log(HARI_INI, { prayers: sholatSemua(true) })),
  "sebagian"
);
assert.equal(
  statusHari(
    log(HARI_INI, {
      prayers: sholatSemua(true),
      fasting: true,
      tilawah_pages: 1,
    })
  ),
  "sebagian"
);
assert.equal(
  statusHari(
    log(HARI_INI, {
      prayers: { ...sholatSemua(true), tarawih: true },
      fasting: true,
      tilawah_pages: 1,
    })
  ),
  "penuh"
);
assert.equal(statusHari(log(HARI_INI, { condition: "haid" })), "haid");
const catatanHaid = normalisasiCatatan({
  condition: "haid",
  prayers: { ...sholatSemua(true), tarawih: true },
  fasting: true,
  tilawah_pages: 2,
});
assert.equal(catatanHaid.prayers.subuh, false);
assert.equal(catatanHaid.prayers.isya, false);
assert.equal(catatanHaid.prayers.tarawih, false);
assert.equal(catatanHaid.fasting, false);
assert.equal(catatanHaid.tilawah_pages, 2);
const catatanLama = normalisasiCatatan({
  prayers: sholatSemua(true),
  extras: { tarawih: true, dzikir_pagi: true, asing: true },
});
assert.equal(catatanLama.prayers.tarawih, true);
assert.deepEqual(catatanLama.extras, { dzikir_pagi: true });
assert.equal(statusHari(log(HARI_INI, { condition: "sakit" })), "sakit");
assert.equal(
  statusHari(log(HARI_INI, { condition: "sakit", prayers: { subuh: true } })),
  "sebagian"
);
assert.deepEqual(
  kekuranganHari(
    log(HARI_INI, { prayers: { subuh: true }, tilawah_pages: 1 })
  ),
  ["Dzuhur", "Ashar", "Maghrib", "Isya", "Puasa", "Tarawih"]
);
assert.deepEqual(kekuranganHari(undefined), [
  "Subuh",
  "Dzuhur",
  "Ashar",
  "Maghrib",
  "Isya",
  "Puasa",
  "Tilawah",
  "Tarawih",
]);

assert.deepEqual(ringkasanHarian(undefined), {
  sholat: 0,
  selesai: 0,
  puasa: false,
  halaman: 0,
  status: "kosong",
});
const ringkas = ringkasanHarian(
  log(HARI_INI, {
    prayers: { subuh: true, dzuhur: true, ashar: true },
    fasting: true,
    tilawah_pages: 5,
  })
);
assert.equal(ringkas.sholat, 3);
assert.equal(ringkas.selesai, 5);
assert.equal(ringkas.puasa, true);
assert.equal(ringkas.halaman, 5);
assert.equal(ringkas.status, "sebagian");

// Data kosong tidak boleh menghasilkan NaN.
const kosong = hitungMingguan([], HARI_INI);
assert.equal(kosong.hari.length, 7);
assert.equal(kosong.hari[0].tanggal, "2026-12-25");
assert.equal(kosong.hari[6].tanggal, HARI_INI);
assert.equal(kosong.totalSholat, 0);
assert.equal(kosong.totalSholatMaksimal, 35);
assert.equal(kosong.hariAktif, 0);
assert.deepEqual(kosong.tilawah, {
  total: 0,
  rataRata: 0,
  sebelumnya: 0,
  selisih: 0,
});
assert.equal(kosong.hariTerbaik, null);
assert.equal(kosong.konsistensi.every((item) => item.persen === 0), true);
assert.doesNotMatch(JSON.stringify(kosong), /NaN/);

// Semua lengkap: 5 sholat x 7 hari = 35.
const lengkap = hitungMingguan(
  deretTujuh(HARI_INI, -6).map((tanggal) =>
    log(tanggal, { prayers: sholatSemua(true) })
  ),
  HARI_INI
);
assert.equal(lengkap.totalSholat, 35);
assert.equal(lengkap.hariAktif, 7);
assert.equal(lengkap.konsistensi.every((item) => item.persen === 100), true);
assert.equal(lengkap.wawasan, "Semua sholat lengkap pekan ini");
assert.notEqual(lengkap.hariTerbaik, null);

// Hari haid tidak dihitung ke kewajiban sholat.
const pekanHaid = hitungMingguan(
  deretTujuh(HARI_INI, -6).map((tanggal, indeks) =>
    log(
      tanggal,
      indeks === 0
        ? { condition: "haid" }
        : {
            prayers: sholatSemua(true),
            fasting: true,
            tilawah_pages: 1,
          }
    )
  ),
  HARI_INI
);
assert.equal(pekanHaid.totalSholat, 30);
assert.equal(pekanHaid.totalSholatMaksimal, 30);
assert.equal(pekanHaid.konsistensi.every((item) => item.persen === 100), true);
assert.equal(pekanHaid.wawasan, "Semua sholat lengkap pekan ini");

// Satu sholat sering terlewat: Subuh hanya 2 dari 7 hari (29%).
const seringTerlewat = hitungMingguan(
  deretTujuh(HARI_INI, -6).map((tanggal, indeks) =>
    log(tanggal, {
      prayers: {
        ...sholatSemua(true),
        subuh: indeks < 2,
      },
    })
  ),
  HARI_INI
);
assert.equal(seringTerlewat.totalSholat, 30);
const subuh = seringTerlewat.konsistensi.find((item) => item.kunci === "subuh");
assert.equal(subuh.persen, 29);
assert.match(seringTerlewat.wawasan, /Subuh/);
assert.match(seringTerlewat.wawasan, /29%/);

// Selisih tilawah: 7 hari terakhir 70, 7 hari sebelumnya 28.
const logsTilawah = [
  ...deretTujuh(HARI_INI, -13).map((tanggal) =>
    log(tanggal, { tilawah_pages: 4 })
  ),
  ...deretTujuh(HARI_INI, -6).map((tanggal) =>
    log(tanggal, { tilawah_pages: 10 })
  ),
];
const mingguanTilawah = hitungMingguan(logsTilawah, HARI_INI);
assert.deepEqual(mingguanTilawah.tilawah, {
  total: 70,
  rataRata: 10,
  sebelumnya: 28,
  selisih: 42,
});

// Hari terbaik: sholat terbanyak dulu, lalu tilawah terbanyak.
const tie = hitungMingguan(
  [
    log(geser(HARI_INI, -2), {
      prayers: { ...sholatSemua(false), subuh: true, dzuhur: true },
      tilawah_pages: 3,
    }),
    log(geser(HARI_INI, -1), {
      prayers: { ...sholatSemua(false), subuh: true, dzuhur: true },
      tilawah_pages: 9,
    }),
  ],
  HARI_INI
);
assert.equal(tie.hariTerbaik.tanggal, geser(HARI_INI, -1));
assert.equal(tie.hariTerbaik.tilawah, 9);

// Ringkasan laporan: baris tanpa catatan tidak ikut beruntun.
const tanggalLaporan = [
  "2027-02-08",
  "2027-02-09",
  "2027-02-10",
  "2027-02-11",
];
const laporan = ringkasanLaporan(
  [
    log(tanggalLaporan[0], {
      prayers: { ...sholatSemua(true), tarawih: true },
      fasting: true,
      tilawah_pages: 4,
    }),
    log(tanggalLaporan[1], {
      prayers: { subuh: true },
      tilawah_pages: 2,
    }),
    log(tanggalLaporan[3], {
      prayers: sholatSemua(true),
      fasting: true,
    }),
  ],
  tanggalLaporan
);
assert.deepEqual(laporan, {
  totalHari: 4,
  hariWajib: 4,
  totalSholatMaksimal: 20,
  hariLengkap: 1,
  totalSholat: 11,
  hariPuasa: 2,
  totalHalaman: 6,
  beruntunTerpanjang: 2,
});
assert.deepEqual(
  ringkasanLaporan(
    [
      log(tanggalLaporan[0], { condition: "haid" }),
      log(tanggalLaporan[1], {
        prayers: { ...sholatSemua(true), tarawih: true },
        fasting: true,
        tilawah_pages: 1,
      }),
      log(tanggalLaporan[3], {
        prayers: { ...sholatSemua(true), tarawih: true },
        fasting: true,
        tilawah_pages: 1,
      }),
    ],
    tanggalLaporan
  ),
  {
    totalHari: 4,
    hariWajib: 3,
    totalSholatMaksimal: 15,
    hariLengkap: 2,
    totalSholat: 10,
    hariPuasa: 2,
    totalHalaman: 2,
    beruntunTerpanjang: 2,
  }
);
assert.equal(
  ringkasanLaporan(
    [
      log(tanggalLaporan[0], {
        prayers: sholatSemua(true),
        fasting: true,
        tilawah_pages: 1,
      }),
    ],
    [tanggalLaporan[0]]
  ).hariLengkap,
  0
);
assert.deepEqual(ringkasanLaporan([], tanggalLaporan), {
  totalHari: 4,
  hariWajib: 4,
  totalSholatMaksimal: 20,
  hariLengkap: 0,
  totalSholat: 0,
  hariPuasa: 0,
  totalHalaman: 0,
  beruntunTerpanjang: 0,
});

// Perkembangan harian: sholat dulu, lalu tilawah.
assert.equal(
  bandingkanHari({ sholat: 4, tilawah: 2 }, { sholat: 3, tilawah: 20 }),
  "naik"
);
assert.equal(
  bandingkanHari({ sholat: 3, tilawah: 1 }, { sholat: 3, tilawah: 5 }),
  "turun"
);
assert.equal(
  bandingkanHari({ sholat: 2, tilawah: 4 }, { sholat: 2, tilawah: 4 }),
  "sama"
);
assert.equal(
  bandingkanHari({ sholat: 0, tilawah: 0 }, { sholat: 0, tilawah: 0 }),
  "sama"
);
assert.equal(
  bandingkanHari({ sholat: 1, tilawah: 0 }, { sholat: 0, tilawah: 0 }),
  "naik"
);

// Ringkasan story memakai istilah yang sama dengan rekap dan tidak
// menampilkan angka wajib saat haid.
assert.equal(labelStatusStory("penuh"), "Penuh");
assert.equal(labelStatusStory("kosong"), "Kosong");
assert.equal(
  deskripsiStatusStory("haid"),
  "Sholat, puasa & tarawih tidak wajib"
);
assert.equal(deskripsiStatusStory("sakit"), "Catat ibadah yang mampu");
assert.equal(deskripsiStatusStory("kosong"), "Belum ada catatan hari ini");
assert.equal(labelSholatStory({ sholat: 5, haid: false }), "5/5");
assert.equal(labelSholatStory({ sholat: 0, haid: true }), "-");
assert.equal(labelPuasaStory({ puasa: true, haid: false }), "Sudah");
assert.equal(labelPuasaStory({ puasa: false, haid: false }), "Belum");
assert.equal(labelPuasaStory({ puasa: true, haid: true }), "-");
assert.equal(labelTarawihStory({ tarawih: true, haid: false }), "Sudah");
assert.equal(labelTarawihStory({ tarawih: false, haid: false }), "Belum");
assert.equal(labelTarawihStory({ tarawih: true, haid: true }), "-");
assert.equal(
  hariTercatatStory([
    { tanggal: "2027-02-08", hari: "Senin", angka: 8, status: "kosong" },
    { tanggal: "2027-02-09", hari: "Selasa", angka: 9, status: "haid" },
    { tanggal: "2027-02-10", hari: "Rabu", angka: 10, status: "sebagian" },
  ]),
  2
);

console.log("rekap: ok");
