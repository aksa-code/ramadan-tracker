import { jsPDF } from "jspdf";

export type KondisiHarian = "haid" | "sakit" | null;

export type BarisLaporanPdf = {
  hari: string;
  tanggal: string;
  sholat: boolean[];
  puasa: boolean;
  tarawih: boolean;
  kondisi: KondisiHarian;
  tilawah: number | null;
};

export type LaporanPdfData = {
  label: string;
  judul: string;
  nama: string;
  periode: string;
  dibuat: string;
  ringkasan: { label: string; nilai: string }[];
  baris: BarisLaporanPdf[];
  catatan: { tanggal: string; isi: string }[];
};

type Warna = [number, number, number];

const WARNA = {
  bg: [241, 243, 240] as Warna,
  card: [255, 255, 255] as Warna,
  ink: [20, 33, 31] as Warna,
  muted: [85, 98, 94] as Warna,
  primary: [15, 127, 68] as Warna,
  primaryDark: [6, 78, 50] as Warna,
  mutedOnDark: [205, 229, 216] as Warna,
  line: [227, 233, 230] as Warna,
  dash: [184, 196, 191] as Warna,
  amber: [245, 185, 33] as Warna,
  partial: [191, 230, 207] as Warna,
  baris: [247, 248, 246] as Warna,
};

const KOLOM_SHOLAT = ["Subuh", "Dzuhur", "Ashar", "Maghrib", "Isya"];
const LEBAR_KOLOM = [19, 21, 16, 16, 16, 16, 16, 15, 15, 15, 25];
const MARGIN = 10;
const LEBAR_KONTEN = 190;
const TABEL_Y = 74;
const KEPALA_TABEL_H = 6.2;
const BARIS_TABEL_H = 4.75;

function isi(doc: jsPDF, warna: Warna) {
  doc.setFillColor(warna[0], warna[1], warna[2]);
}

function garis(doc: jsPDF, warna: Warna) {
  doc.setDrawColor(warna[0], warna[1], warna[2]);
}

function teks(doc: jsPDF, warna: Warna) {
  doc.setTextColor(warna[0], warna[1], warna[2]);
}

function teksAman(nilai: string): string {
  return nilai.replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, " ");
}

function pendek(doc: jsPDF, nilai: string, lebar: number): string {
  const aman = teksAman(nilai);
  if (doc.getTextWidth(aman) <= lebar) return aman;
  let hasil = aman;
  while (hasil.length > 1 && doc.getTextWidth(`${hasil}...`) > lebar) {
    hasil = hasil.slice(0, -1);
  }
  return `${hasil.trimEnd()}...`;
}

function barisTerbatas(
  doc: jsPDF,
  nilai: string,
  lebar: number,
  maksBaris: number
): string[] {
  const terpecah = (doc.splitTextToSize(teksAman(nilai), lebar) as string[]) ?? [];
  if (terpecah.length <= maksBaris) return terpecah;
  if (maksBaris <= 0) return [];
  const hasil = terpecah.slice(0, maksBaris);
  let akhir = hasil[maksBaris - 1];
  while (akhir.length > 0 && doc.getTextWidth(`${akhir}...`) > lebar) {
    akhir = akhir.slice(0, -1);
  }
  hasil[maksBaris - 1] = `${akhir.trimEnd()}...`;
  return hasil;
}

function gambarCentang(doc: jsPDF, cx: number, cy: number, aktif: boolean) {
  if (!aktif) {
    garis(doc, WARNA.dash);
    doc.setLineWidth(0.3);
    doc.line(cx - 1.2, cy, cx + 1.2, cy);
    return;
  }

  isi(doc, WARNA.partial);
  doc.circle(cx, cy, 1.55, "F");
  garis(doc, WARNA.primary);
  doc.setLineWidth(0.4);
  doc.line(cx - 0.65, cy + 0.05, cx - 0.15, cy + 0.6);
  doc.line(cx - 0.15, cy + 0.6, cx + 0.8, cy - 0.55);
}

function kartu(doc: jsPDF, x: number, y: number, w: number, h: number) {
  isi(doc, WARNA.card);
  garis(doc, WARNA.line);
  doc.setLineWidth(0.2);
  doc.roundedRect(x, y, w, h, 2.5, 2.5, "FD");
}

export function buatPdfLaporan(data: LaporanPdfData): jsPDF {
  const doc = new jsPDF({
    unit: "mm",
    format: "a4",
    orientation: "portrait",
    compress: true,
  });

  doc.setProperties({
    title: data.judul,
    subject: "Laporan ibadah Ramadan",
    author: "Tracker Ramadan",
    creator: "Tracker Ramadan",
  });

  // Latar kertas.
  isi(doc, WARNA.bg);
  doc.rect(0, 0, 210, 297, "F");

  // Header.
  isi(doc, WARNA.primaryDark);
  doc.roundedRect(MARGIN, MARGIN, LEBAR_KONTEN, 34, 5, 5, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  teks(doc, WARNA.amber);
  doc.text(teksAman(data.label), 16, 16.2);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  teks(doc, WARNA.card);
  doc.text(pendek(doc, data.judul, 178), 16, 24.2);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  teks(doc, WARNA.mutedOnDark);
  doc.text("Catatan harian sholat, puasa, tarawih, dan tilawah", 16, 29.6);

  garis(doc, [34, 97, 74]);
  doc.setLineWidth(0.2);
  doc.line(16, 32.5, 194, 32.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.3);
  teks(doc, WARNA.card);
  doc.text(
    `Pengguna: ${pendek(doc, data.nama, 98)}`,
    16,
    36.8
  );
  doc.text(`Dibuat: ${teksAman(data.dibuat)}`, 194, 36.8, { align: "right" });
  doc.setTextColor(
    WARNA.mutedOnDark[0],
    WARNA.mutedOnDark[1],
    WARNA.mutedOnDark[2]
  );
  doc.text(`Periode: ${teksAman(data.periode)}`, 16, 41);

  // Lima kotak ringkasan.
  const lebarKartu = (LEBAR_KONTEN - 4 * 2) / 5;
  data.ringkasan.slice(0, 5).forEach((item, indeks) => {
    const x = MARGIN + indeks * (lebarKartu + 2);
    kartu(doc, x, 48, lebarKartu, 16);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.3);
    teks(doc, WARNA.muted);
    doc.text(pendek(doc, item.label, lebarKartu - 6), x + 3, 53.8);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    teks(doc, WARNA.primaryDark);
    doc.text(pendek(doc, item.nilai, lebarKartu - 6), x + 3, 60.8);
  });

  // Judul tabel.
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  teks(doc, WARNA.ink);
  doc.text("Rekap harian 30 hari", 10, 70.8);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  teks(doc, WARNA.muted);
  doc.text("Centang = tercatat, garis = belum ada, Haid = tidak wajib", 200, 70.8, {
    align: "right",
  });

  // Tabel 30 hari.
  const tinggiTabel = KEPALA_TABEL_H + 30 * BARIS_TABEL_H;
  isi(doc, WARNA.card);
  garis(doc, WARNA.line);
  doc.setLineWidth(0.2);
  doc.roundedRect(MARGIN, TABEL_Y, LEBAR_KONTEN, tinggiTabel, 2.5, 2.5, "FD");

  isi(doc, WARNA.primaryDark);
  doc.roundedRect(MARGIN, TABEL_Y, LEBAR_KONTEN, KEPALA_TABEL_H, 2.5, 2.5, "F");
  doc.rect(MARGIN, TABEL_Y + KEPALA_TABEL_H - 2.5, LEBAR_KONTEN, 2.5, "F");

  const judulKolom = [
    "Hari",
    "Tanggal",
    ...KOLOM_SHOLAT,
    "Puasa",
    "Tarawih",
    "Kondisi",
    "Tilawah",
  ];
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  teks(doc, WARNA.card);
  let xKolom = MARGIN;
  judulKolom.forEach((judul, indeks) => {
    const lebar = LEBAR_KOLOM[indeks];
    doc.text(judul, xKolom + lebar / 2, TABEL_Y + 4.1, { align: "center" });
    xKolom += lebar;
  });

  for (let indeks = 0; indeks < 30; indeks += 1) {
    const baris = data.baris[indeks];
    if (!baris) break;
    const y = TABEL_Y + KEPALA_TABEL_H + indeks * BARIS_TABEL_H;
    if (indeks % 2 === 0) {
      isi(doc, WARNA.baris);
      doc.rect(MARGIN + 0.2, y, LEBAR_KONTEN - 0.4, BARIS_TABEL_H, "F");
    }
    const tengahY = y + BARIS_TABEL_H / 2;
    const baseline = tengahY + 0.85;
    let x = MARGIN;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.8);
    teks(doc, WARNA.ink);
    doc.text(pendek(doc, baris.hari, LEBAR_KOLOM[0] - 2), x + LEBAR_KOLOM[0] / 2, baseline, { align: "center" });
    x += LEBAR_KOLOM[0];

    teks(doc, WARNA.muted);
    doc.text(pendek(doc, baris.tanggal, LEBAR_KOLOM[1] - 2), x + LEBAR_KOLOM[1] / 2, baseline, { align: "center" });
    x += LEBAR_KOLOM[1];

    for (let kolom = 0; kolom < 5; kolom += 1) {
      const lebar = LEBAR_KOLOM[2 + kolom];
      gambarCentang(doc, x + lebar / 2, tengahY, baris.sholat[kolom] === true);
      x += lebar;
    }

    gambarCentang(doc, x + LEBAR_KOLOM[7] / 2, tengahY, baris.puasa);
    x += LEBAR_KOLOM[7];

    gambarCentang(doc, x + LEBAR_KOLOM[8] / 2, tengahY, baris.tarawih);
    x += LEBAR_KOLOM[8];

    const labelKondisi =
      baris.kondisi === "haid"
        ? "Haid"
        : baris.kondisi === "sakit"
          ? "Sakit"
          : "-";
    doc.setFont("helvetica", baris.kondisi ? "bold" : "normal");
    doc.setFontSize(6.5);
    teks(doc, baris.kondisi ? WARNA.ink : WARNA.dash);
    doc.text(labelKondisi, x + LEBAR_KOLOM[9] / 2, baseline, {
      align: "center",
    });
    x += LEBAR_KOLOM[9];

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.8);
    teks(doc, baris.tilawah === null ? WARNA.dash : WARNA.ink);
    doc.text(
      baris.tilawah === null ? "-" : String(baris.tilawah),
      x + LEBAR_KOLOM[10] / 2,
      baseline,
      { align: "center" }
    );
  }

  isi(doc, WARNA.card);
  garis(doc, WARNA.line);
  doc.setLineWidth(0.2);
  doc.roundedRect(MARGIN, TABEL_Y, LEBAR_KONTEN, tinggiTabel, 2.5, 2.5, "S");

  // Catatan harian dan kotak evaluasi.
  const yBawah = 227;
  const tinggiBawah = 55;
  kartu(doc, 10, yBawah, 116, tinggiBawah);
  kartu(doc, 132, yBawah, 68, tinggiBawah);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  teks(doc, WARNA.ink);
  doc.text("Catatan harian", 14, yBawah + 6.5);
  doc.text("Catatan evaluasi untuk tahun depan", 136, yBawah + 6.5);

  const isiCatatan =
    data.catatan.length > 0
      ? data.catatan
          .map((item) => `${teksAman(item.tanggal)}: ${teksAman(item.isi)}`)
          .join("\n")
      : "Belum ada catatan harian.";
  doc.setFont("helvetica", data.catatan.length > 0 ? "normal" : "italic");
  doc.setFontSize(6.8);
  teks(doc, data.catatan.length > 0 ? WARNA.ink : WARNA.muted);
  const barisCatatan = barisTerbatas(doc, isiCatatan, 108, 13);
  barisCatatan.forEach((baris, indeks) => {
    doc.text(baris, 14, yBawah + 12.5 + indeks * 3.05);
  });

  garis(doc, WARNA.dash);
  doc.setLineWidth(0.25);
  for (let indeks = 0; indeks < 3; indeks += 1) {
    const y = yBawah + 22 + indeks * 11;
    doc.line(136, y, 196, y);
  }

  // Footer.
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  teks(doc, WARNA.muted);
  doc.text("Dibuat dengan Tracker Ramadan", 105, 289, { align: "center" });

  return doc;
}
