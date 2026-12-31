import assert from "node:assert/strict";
import { KUNCI_ZIKIR, ZIKIR, pilihWaktuZikir } from "../lib/zikir.ts";

assert.equal(ZIKIR.pagi.length, 18);
assert.equal(ZIKIR.petang.length, 14);
assert.deepEqual(KUNCI_ZIKIR, {
  pagi: "dzikir_pagi",
  petang: "dzikir_petang",
});

for (const waktu of ["pagi", "petang"]) {
  const daftar = ZIKIR[waktu];
  const id = new Set();
  for (const butir of daftar) {
    assert.equal(typeof butir.id, "string");
    assert.equal(id.has(butir.id), false, `id ganda: ${butir.id}`);
    id.add(butir.id);
    assert.equal(typeof butir.jumlah, "string");
    assert.ok(butir.jumlah.length > 0);
    assert.ok(butir.teks.length > 0);
    for (const teks of butir.teks) {
      assert.ok(teks.arab.length > 0);
      assert.ok(teks.arti.length > 0);
    }
  }
}

const pagi = ZIKIR.pagi;
assert.equal(pagi[0].nama, "Ayat Kursi");
assert.equal(pagi[1].teks.length, 3);
assert.match(pagi[12].jumlah, /^100/);
assert.match(pagi[16].catatan ?? "", /Shubuh/);
assert.equal(ZIKIR.petang[13].id, "petang-14");
assert.equal(pilihWaktuZikir("petang"), "petang");
assert.equal(pilihWaktuZikir("pagi"), "pagi");
assert.equal(pilihWaktuZikir("lain"), "pagi");
assert.equal(pilihWaktuZikir(undefined), "pagi");
assert.equal(pilihWaktuZikir(["petang"]), "petang");

console.log("zikir: ok");
