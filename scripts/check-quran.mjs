import assert from "node:assert/strict";
import {
  TOTAL_HALAMAN,
  bersihkanTerjemahan,
  keAngkaArab,
  parseHalaman,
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

console.log("quran: ok");
