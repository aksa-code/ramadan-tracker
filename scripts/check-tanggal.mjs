import assert from "node:assert/strict";
import {
  daftarTanggalRamadan,
  geserTanggal,
  hariKeRamadan,
  hitungStreak,
  labelTanggal,
  tanggalHariIni,
} from "../lib/tanggal.ts";

assert.equal(hariKeRamadan("2027-02-08"), 1);
assert.equal(hariKeRamadan("2027-03-09"), 30);
assert.equal(hariKeRamadan("2027-03-10"), null);
assert.equal(hariKeRamadan("2027-02-07"), null);
assert.equal(daftarTanggalRamadan().length, 30);
assert.equal(geserTanggal("2027-03-01", -1), "2027-02-28");
assert.equal(geserTanggal("2027-02-28", 1), "2027-03-01");
assert.equal(
  hitungStreak(["2027-02-10", "2027-02-09", "2027-02-08"], "2027-02-10"),
  3
);
assert.equal(
  hitungStreak(["2027-02-10", "2027-02-08"], "2027-02-10"),
  1
);
assert.equal(labelTanggal("2027-02-08").angka, 8);
assert.match(tanggalHariIni(), /^\d{4}-\d{2}-\d{2}$/);

console.log("tanggal: ok");
