import {
  SHOLAT,
  adaAktivitas,
  jumlahSelesai,
  jumlahSholat,
  type CatatanHarian,
  type KunciSholat,
} from "./ibadah.ts";
import { geserTanggal } from "./tanggal.ts";

export type StatusHari = "penuh" | "sebagian" | "kosong";

export type LogRekap = {
  tanggal: string;
  catatan: CatatanHarian;
};

function catatanDari(log?: LogRekap | null): CatatanHarian | null {
  return log?.catatan ?? null;
}

function halamanDari(log?: LogRekap | null): number {
  const halaman = log?.catatan.tilawah_pages;
  return typeof halaman === "number" && Number.isFinite(halaman)
    ? Math.max(0, Math.trunc(halaman))
    : 0;
}

export function statusHari(log?: LogRekap | null): StatusHari {
  const catatan = catatanDari(log);
  if (!catatan || !adaAktivitas(catatan)) return "kosong";
  return jumlahSholat(catatan) === SHOLAT.length ? "penuh" : "sebagian";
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

  const konsistensi: KonsistensiSholat[] = SHOLAT.map(({ kunci, nama }) => {
    let tercatat = 0;
    for (const tanggal of tanggalPekan) {
      if (peta.get(tanggal)?.catatan.prayers[kunci] === true) tercatat += 1;
    }
    return {
      kunci,
      nama,
      persen: Math.round((tercatat / HARI_PEKAN) * 100),
      hari: tercatat,
    };
  });

  const semuaLengkap = konsistensi.every((item) => item.persen === 100);
  const terendah = konsistensi.reduce((a, b) => (b.persen < a.persen ? b : a));
  const wawasan = semuaLengkap
    ? "Semua sholat lengkap pekan ini"
    : `${terendah.nama} paling perlu diperhatikan pekan ini (${terendah.persen}%).`;

  const totalTilawah = hari.reduce((total, item) => total + item.tilawah, 0);
  const totalSebelumnya = Array.from({ length: HARI_PEKAN }, (_, indeks) =>
    geserTanggal(hariIni, indeks - (2 * HARI_PEKAN - 1))
  ).reduce((total, tanggal) => total + halamanDari(peta.get(tanggal)), 0);

  let hariTerbaik: HariTerbaik | null = null;
  for (const item of hari) {
    if (item.status === "kosong") continue;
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
    totalSholatMaksimal: HARI_PEKAN * SHOLAT.length,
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

  for (const tanggal of daftarTanggal) {
    const ringkasan = ringkasanHarian(peta.get(tanggal));
    if (ringkasan.status === "penuh") hariLengkap += 1;
    totalSholat += ringkasan.sholat;
    if (ringkasan.puasa) hariPuasa += 1;
    totalHalaman += ringkasan.halaman;

    if (ringkasan.status !== "kosong") {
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
    totalSholatMaksimal: daftarTanggal.length * SHOLAT.length,
    hariLengkap,
    totalSholat,
    hariPuasa,
    totalHalaman,
    beruntunTerpanjang,
  };
}
