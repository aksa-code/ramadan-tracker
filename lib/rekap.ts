import {
  SHOLAT,
  TOTAL_IBADAH,
  adaAktivitas,
  halamanTilawah,
  jumlahSelesai,
  jumlahSholat,
  type CatatanHarian,
  type KunciSholat,
} from "./ibadah.ts";
import { geserTanggal } from "./tanggal.ts";

export type StatusHari = "penuh" | "sebagian" | "haid" | "sakit" | "kosong";

export type LogRekap = {
  tanggal: string;
  catatan: CatatanHarian;
};

function catatanDari(log?: LogRekap | null): CatatanHarian | null {
  return log?.catatan ?? null;
}

function halamanDari(log?: LogRekap | null): number {
  return halamanTilawah(log?.catatan.tilawah_pages);
}

export function statusHari(log?: LogRekap | null): StatusHari {
  const catatan = catatanDari(log);
  if (catatan?.condition === "haid") return "haid";
  if (!catatan || !adaAktivitas(catatan)) {
    return catatan?.condition === "sakit" ? "sakit" : "kosong";
  }
  return jumlahSelesai(catatan) === TOTAL_IBADAH ? "penuh" : "sebagian";
}

export function kekuranganHari(log?: LogRekap | null): string[] {
  const catatan = catatanDari(log);
  if (!catatan) {
    return [
      ...SHOLAT.map((item) => item.nama),
      "Puasa",
      "Tilawah",
      "Tarawih",
    ];
  }
  const kurang: string[] = SHOLAT.filter(
    ({ kunci }) => catatan.prayers[kunci] !== true
  ).map((item) => item.nama);
  if (!catatan.fasting) kurang.push("Puasa");
  if (catatan.tilawah_pages <= 0) kurang.push("Tilawah");
  if (catatan.prayers.tarawih !== true) kurang.push("Tarawih");
  return kurang;
}

export function hariAktifAtauHaid(log?: LogRekap | null): boolean {
  const catatan = catatanDari(log);
  return (
    catatan !== null &&
    (adaAktivitas(catatan) || catatan.condition === "haid")
  );
}

export type RingkasanHarian = {
  sholat: number;
  selesai: number;
  puasa: boolean;
  halaman: number;
  status: StatusHari;
};

export function ringkasanHarian(log?: LogRekap | null): RingkasanHarian {
  const catatan = catatanDari(log);
  if (!catatan) {
    return {
      sholat: 0,
      selesai: 0,
      puasa: false,
      halaman: 0,
      status: "kosong",
    };
  }
  return {
    sholat: jumlahSholat(catatan),
    selesai: jumlahSelesai(catatan),
    puasa: catatan.fasting === true,
    halaman: halamanDari(log),
    status: statusHari(log),
  };
}

export type HariMingguan = {
  tanggal: string;
  sholat: number;
  tilawah: number;
  status: StatusHari;
};

export type KonsistensiSholat = {
  kunci: KunciSholat;
  nama: string;
  persen: number;
  hari: number;
};

export type TilawahMingguan = {
  total: number;
  rataRata: number;
  sebelumnya: number;
  selisih: number;
};

export type HariTerbaik = {
  tanggal: string;
  sholat: number;
  tilawah: number;
};

export type RekapMingguan = {
  hari: HariMingguan[];
  totalSholat: number;
  totalSholatMaksimal: number;
  konsistensi: KonsistensiSholat[];
  wawasan: string;
  tilawah: TilawahMingguan;
  hariTerbaik: HariTerbaik | null;
  hariAktif: number;
};

export type ArahPerubahan = "naik" | "sama" | "turun";

export function bandingkanHari(
  sekarang: Pick<HariMingguan, "sholat" | "tilawah">,
  sebelumnya: Pick<HariMingguan, "sholat" | "tilawah">
): ArahPerubahan {
  if (sekarang.sholat !== sebelumnya.sholat) {
    return sekarang.sholat > sebelumnya.sholat ? "naik" : "turun";
  }
  if (sekarang.tilawah !== sebelumnya.tilawah) {
    return sekarang.tilawah > sebelumnya.tilawah ? "naik" : "turun";
  }
  return "sama";
}

const HARI_PEKAN = 7;

export function hitungMingguan(
  logs: LogRekap[],
  hariIni: string
): RekapMingguan {
  const peta = new Map(logs.map((item) => [item.tanggal, item]));
  const tanggalPekan = Array.from({ length: HARI_PEKAN }, (_, indeks) =>
    geserTanggal(hariIni, indeks - (HARI_PEKAN - 1))
  );

  const hari: HariMingguan[] = tanggalPekan.map((tanggal) => {
    const log = peta.get(tanggal);
    const ringkasan = ringkasanHarian(log);
    return {
      tanggal,
      sholat: ringkasan.sholat,
      tilawah: ringkasan.halaman,
      status: ringkasan.status,
    };
  });

  const totalSholat = hari.reduce((total, item) => total + item.sholat, 0);
  const hariAktif = hari.filter((item) => item.status !== "kosong").length;
  const tanggalWajib = tanggalPekan.filter(
    (tanggal) => peta.get(tanggal)?.catatan.condition !== "haid"
  );

  const konsistensi: KonsistensiSholat[] = SHOLAT.map(({ kunci, nama }) => {
    let tercatat = 0;
    for (const tanggal of tanggalWajib) {
      if (peta.get(tanggal)?.catatan.prayers[kunci] === true) tercatat += 1;
    }
    return {
      kunci,
      nama,
      persen:
        tanggalWajib.length === 0
          ? 0
          : Math.round((tercatat / tanggalWajib.length) * 100),
      hari: tercatat,
    };
  });

  const semuaLengkap =
    tanggalWajib.length > 0 &&
    konsistensi.every((item) => item.persen === 100);
  const terendah = konsistensi.reduce((a, b) => (b.persen < a.persen ? b : a));
  const wawasan =
    tanggalWajib.length === 0
      ? "Tidak ada hari wajib sholat pekan ini."
      : semuaLengkap
        ? "Semua sholat lengkap pekan ini"
        : `${terendah.nama} paling perlu diperhatikan pekan ini (${terendah.persen}%).`;

  const totalTilawah = hari.reduce((total, item) => total + item.tilawah, 0);
  const totalSebelumnya = Array.from({ length: HARI_PEKAN }, (_, indeks) =>
    geserTanggal(hariIni, indeks - (2 * HARI_PEKAN - 1))
  ).reduce((total, tanggal) => total + halamanDari(peta.get(tanggal)), 0);

  let hariTerbaik: HariTerbaik | null = null;
  for (const item of hari) {
    if (
      item.status === "kosong" ||
      item.status === "haid" ||
      item.status === "sakit"
    ) {
      continue;
    }
    if (
      !hariTerbaik ||
      item.sholat > hariTerbaik.sholat ||
      (item.sholat === hariTerbaik.sholat &&
        item.tilawah > hariTerbaik.tilawah)
    ) {
      hariTerbaik = {
        tanggal: item.tanggal,
        sholat: item.sholat,
        tilawah: item.tilawah,
      };
    }
  }

  return {
    hari,
    totalSholat,
    totalSholatMaksimal: tanggalWajib.length * SHOLAT.length,
    konsistensi,
    wawasan,
    tilawah: {
      total: totalTilawah,
      rataRata: Math.round((totalTilawah / HARI_PEKAN) * 10) / 10,
      sebelumnya: totalSebelumnya,
      selisih: totalTilawah - totalSebelumnya,
    },
    hariTerbaik,
    hariAktif,
  };
}

export type RingkasanLaporan = {
  totalHari: number;
  hariWajib: number;
  totalSholatMaksimal: number;
  hariLengkap: number;
  totalSholat: number;
  hariPuasa: number;
  totalHalaman: number;
  beruntunTerpanjang: number;
};

export function ringkasanLaporan(
  logs: LogRekap[],
  daftarTanggal: string[]
): RingkasanLaporan {
  const peta = new Map(logs.map((item) => [item.tanggal, item]));
  let hariLengkap = 0;
  let totalSholat = 0;
  let hariPuasa = 0;
  let totalHalaman = 0;
  let beruntunTerpanjang = 0;
  let beruntunBerjalan = 0;
  let hariWajib = 0;

  for (const tanggal of daftarTanggal) {
    const log = peta.get(tanggal);
    const ringkasan = ringkasanHarian(log);
    if (ringkasan.status === "penuh") hariLengkap += 1;
    totalSholat += ringkasan.sholat;
    if (ringkasan.puasa) hariPuasa += 1;
    totalHalaman += ringkasan.halaman;
    if (log?.catatan.condition !== "haid") hariWajib += 1;

    if (hariAktifAtauHaid(log)) {
      beruntunBerjalan += 1;
      if (beruntunBerjalan > beruntunTerpanjang) {
        beruntunTerpanjang = beruntunBerjalan;
      }
    } else {
      beruntunBerjalan = 0;
    }
  }

  return {
    totalHari: daftarTanggal.length,
    hariWajib,
    totalSholatMaksimal: hariWajib * SHOLAT.length,
    hariLengkap,
    totalSholat,
    hariPuasa,
    totalHalaman,
    beruntunTerpanjang,
  };
}
