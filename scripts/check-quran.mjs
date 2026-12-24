import assert from "node:assert/strict";
import {
  TOTAL_HALAMAN,
  bersihkanTerjemahan,
  halamanSetelahTerakhir,
  hitungTilawahSetelahTanda,
  keAngkaArab,
  parseHalaman,
  rencanaSinkronQuran,
  rencanaTandaHalaman,
} from "../lib/quran.ts";

assert.equal(TOTAL_HALAMAN, 604);
assert.equal(parseHalaman("12"), 12);
assert.equal(parseHalaman(["604"]), 604);
assert.equal(parseHalaman(1), 1);
assert.equal(parseHalaman("0"), null);
assert.equal(parseHalaman("605"), null);
assert.equal(parseHalaman("abc"), null);
assert.equal(parseHalaman("12.5"), null);
assert.equal(parseHalaman(undefined), null);

assert.equal(
  bersihkanTerjemahan("Allah.<sup foot_note=1>1</sup> Yang Maha"),
  "Allah. Yang Maha"
);
assert.equal(bersihkanTerjemahan("A &amp; B <b>c</b>"), "A & B c");
assert.equal(bersihkanTerjemahan("  spasi   ganda  "), "spasi ganda");

assert.equal(keAngkaArab(255), "٢٥٥");

assert.equal(hitungTilawahSetelahTanda(10, 0, 1), 11);
assert.equal(hitungTilawahSetelahTanda(0, 0, 1), 1);
assert.equal(hitungTilawahSetelahTanda(1, 1, 2), 2);
assert.equal(hitungTilawahSetelahTanda(1, 1, 0), 0);
assert.equal(hitungTilawahSetelahTanda(10, 1, 0), 9);
assert.equal(hitungTilawahSetelahTanda(3, 3, 2), 2);
assert.equal(hitungTilawahSetelahTanda(5, 2, 3), 6);
assert.equal(hitungTilawahSetelahTanda(2, 2, 2), 2);
assert.equal(hitungTilawahSetelahTanda(0, 1, 0), 0);
assert.equal(hitungTilawahSetelahTanda(-5, 0, 1), 1);
assert.equal(hitungTilawahSetelahTanda(9999, 0, 1), 9999);

assert.equal(halamanSetelahTerakhir(0), 1);
assert.equal(halamanSetelahTerakhir(-1), 1);
assert.equal(halamanSetelahTerakhir(10), 11);
assert.equal(halamanSetelahTerakhir(603), 604);
assert.equal(halamanSetelahTerakhir(604), 604);
assert.equal(halamanSetelahTerakhir(700), 604);
assert.equal(halamanSetelahTerakhir(Number.NaN), 1);

assert.deepEqual(rencanaTandaHalaman([], 2, 2), {
  tambah: [3, 4],
  hapus: [],
});
assert.deepEqual(rencanaTandaHalaman([], 2, 0), {
  tambah: [1, 2],
  hapus: [],
});
assert.deepEqual(rencanaTandaHalaman([1, 2], 2, 2), {
  tambah: [],
  hapus: [],
});
assert.deepEqual(rencanaTandaHalaman([3, 4], 1, 4), {
  tambah: [],
  hapus: [4],
});
assert.deepEqual(rencanaTandaHalaman([3, 4], 0, 4), {
  tambah: [],
  hapus: [4, 3],
});
assert.deepEqual(rencanaTandaHalaman([3, 4], 4, 4), {
  tambah: [5, 6],
  hapus: [],
});
assert.deepEqual(rencanaTandaHalaman([3, 3], 1, 3), {
  tambah: [],
  hapus: [],
});
assert.deepEqual(rencanaTandaHalaman([], 2, 603), {
  tambah: [604],
  hapus: [],
});
assert.deepEqual(rencanaTandaHalaman([], 2, 604), {
  tambah: [],
  hapus: [],
});

assert.deepEqual(
  rencanaSinkronQuran(
    [{ log_date: "2026-12-20", tilawah_pages: 2 }, { log_date: "2026-12-21", tilawah_pages: 8 }],
    [{ read_date: "2026-12-21", page: 1 }, { read_date: "2026-12-21", page: 2 }, { read_date: "2026-12-21", page: 3 }, { read_date: "2026-12-21", page: 4 }, { read_date: "2026-12-21", page: 5 }, { read_date: "2026-12-21", page: 6 }, { read_date: "2026-12-21", page: 7 }, { read_date: "2026-12-21", page: 8 }]
  ),
  {
    tambah: [
      { read_date: "2026-12-20", page: 9 },
      { read_date: "2026-12-20", page: 10 },
    ],
    hapus: [],
  }
);
assert.deepEqual(
  rencanaSinkronQuran(
    [{ log_date: "2026-12-20", tilawah_pages: 1 }],
    [{ read_date: "2026-12-20", page: 1 }]
  ),
  { tambah: [], hapus: [] }
);
assert.deepEqual(
  rencanaSinkronQuran(
    [{ log_date: "2026-12-20", tilawah_pages: 3 }, { log_date: "2026-12-21", tilawah_pages: 1 }],
    []
  ),
  {
    tambah: [
      { read_date: "2026-12-20", page: 1 },
      { read_date: "2026-12-20", page: 2 },
      { read_date: "2026-12-20", page: 3 },
      { read_date: "2026-12-21", page: 4 },
    ],
    hapus: [],
  }
);
assert.deepEqual(
  rencanaSinkronQuran(
    [{ log_date: "2026-12-21", tilawah_pages: 6 }],
    [{ read_date: "2026-12-21", page: 6 }]
  ),
  {
    tambah: [1, 2, 3, 4, 5].map((page) => ({
      read_date: "2026-12-21",
      page,
    })),
    hapus: [],
  }
);
assert.deepEqual(
  rencanaSinkronQuran(
    [{ log_date: "2026-12-21", tilawah_pages: 6 }],
    [6, 7, 8, 9, 10, 11].map((page) => ({
      read_date: "2026-12-21",
      page,
    }))
  ),
  {
    tambah: [1, 2, 3, 4, 5].map((page) => ({
      read_date: "2026-12-21",
      page,
    })),
    hapus: [7, 8, 9, 10, 11].map((page) => ({
      read_date: "2026-12-21",
      page,
    })),
  }
);

console.log("quran: ok");

