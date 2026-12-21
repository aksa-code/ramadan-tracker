import assert from "node:assert/strict";
import {
  LOKASI_JAKARTA,
  acaraBerikutnya,
  formatJam,
  hitungWaktuSholat,
  sisaWaktu,
} from "../lib/waktu-sholat.ts";

const tanggal = "2027-02-08";
const waktu = hitungWaktuSholat(LOKASI_JAKARTA, tanggal);

assert.equal(waktu.acara.length, 6);
assert.equal(waktu.acara[0].kunci, "imsak");
assert.equal(waktu.acara[1].kunci, "subuh");

assert.equal(
  waktu.acara[0].waktu.getTime(),
  waktu.acara[1].waktu.getTime() - 10 * 60 * 1000
);

for (let i = 1; i < waktu.acara.length; i++) {
  assert.ok(
    waktu.acara[i].waktu.getTime() > waktu.acara[i - 1].waktu.getTime(),
    `urutan ${waktu.acara[i].kunci} harus setelah ${waktu.acara[i - 1].kunci}`
  );
}

const jam = (acara) => Number(formatJam(acara.waktu, "Asia/Jakarta").slice(0, 2));
assert.ok(jam(waktu.acara[1]) >= 4 && jam(waktu.acara[1]) <= 5, "subuh pagi");
assert.ok(jam(waktu.acara[4]) >= 17 && jam(waktu.acara[4]) <= 19, "maghrib petang");
assert.match(formatJam(waktu.acara[1].waktu, "Asia/Jakarta"), /^\d{2}\.\d{2}$/);

const sebelumImsak = new Date(waktu.acara[0].waktu.getTime() - 60 * 60 * 1000);
const berikut = acaraBerikutnya(waktu, LOKASI_JAKARTA, tanggal, sebelumImsak);
assert.equal(berikut.acara.kunci, "imsak");
assert.equal(berikut.besok, false);

const setelahIsya = new Date(waktu.acara[5].waktu.getTime() + 60 * 60 * 1000);
const besok = acaraBerikutnya(waktu, LOKASI_JAKARTA, tanggal, setelahIsya);
assert.equal(besok.acara.kunci, "imsak");
assert.equal(besok.besok, true);

assert.equal(sisaWaktu(0), "kurang dari 1 menit");
assert.equal(sisaWaktu(60 * 1000), "1 menit");
assert.equal(sisaWaktu(60 * 60 * 1000), "1 jam 0 menit");

console.log("waktu-sholat: ok");
