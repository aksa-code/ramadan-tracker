"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import {
  JALUR_API,
  JALUR_BINTANG,
  JALUR_BINTANG_KECIL,
} from "../ikon-streak";
import {
  deskripsiStatusStory,
  hariTercatatStory,
  labelPuasaStory,
  labelSholatStory,
  labelStatusStory,
  type DataStory,
} from "@/lib/story";
import type { StatusHari } from "@/lib/rekap";
import { LABEL_RAMADAN, tingkatStreak } from "@/lib/tanggal";

const LEBAR = 1080;
const TINGGI = 1920;
const BULAT = Math.PI * 2;

const WARNA = {
  primaryDark: "#064E32",
  primary: "#0F7F44",
  arcTrack: "#0A6B45",
  amber: "#F5B921",
  card: "#FFFFFF",
  ink: "#14211F",
  muted: "#55625E",
  mutedOnDark: "#CDE5D8",
  line: "#E3E9E6",
  dash: "#8A9892",
  partial: "#BFE6CF",
  missed: "#E6EAE7",
  bg: "#F1F3F0",
} as const;

type GayaStatus = {
  isi?: string;
  garis?: string;
  teks: string;
};

const GAYA_STATUS: Record<StatusHari, GayaStatus> = {
  penuh: { isi: WARNA.primary, teks: WARNA.card },
  sebagian: { isi: WARNA.partial, teks: WARNA.ink },
  haid: { isi: WARNA.line, teks: WARNA.ink },
  sakit: { isi: WARNA.missed, teks: WARNA.ink },
  kosong: { isi: WARNA.bg, garis: WARNA.dash, teks: WARNA.muted },
};

type OpsiTulis = {
  rata?: CanvasTextAlign;
  dasar?: CanvasTextBaseline;
};

function bentukBulat(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  lebar: number,
  tinggi: number,
  radius: number
) {
  const r = Math.min(radius, lebar / 2, tinggi / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + lebar, y, x + lebar, y + tinggi, r);
  ctx.arcTo(x + lebar, y + tinggi, x, y + tinggi, r);
  ctx.arcTo(x, y + tinggi, x, y, r);
  ctx.arcTo(x, y, x + lebar, y, r);
  ctx.closePath();
}

function bentukLengkung(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  lebar: number,
  tinggi: number,
  radiusAtas: number,
  radiusBawah: number
) {
  const rAtas = Math.min(radiusAtas, lebar / 2, tinggi / 2);
  const rBawah = Math.min(radiusBawah, lebar / 2, tinggi / 2);
  ctx.beginPath();
  ctx.moveTo(x + rAtas, y);
  ctx.lineTo(x + lebar - rAtas, y);
  ctx.arcTo(x + lebar, y, x + lebar, y + tinggi, rAtas);
  ctx.lineTo(x + lebar, y + tinggi - rBawah);
  ctx.arcTo(x + lebar, y + tinggi, x, y + tinggi, rBawah);
  ctx.lineTo(x + rBawah, y + tinggi);
  ctx.arcTo(x, y + tinggi, x, y, rBawah);
  ctx.lineTo(x, y + rAtas);
  ctx.arcTo(x, y, x + lebar, y, rAtas);
  ctx.closePath();
}

function gambarJalur(
  ctx: CanvasRenderingContext2D,
  jalur: Path2D,
  x: number,
  y: number,
  skala: number,
  gaya: { isi?: string; alfa?: number; garis?: string; tebal?: number }
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(skala, skala);
  if (gaya.isi) {
    ctx.globalAlpha = gaya.alfa ?? 1;
    ctx.fillStyle = gaya.isi;
    ctx.fill(jalur);
  }
  if (gaya.garis) {
    ctx.globalAlpha = 1;
    ctx.strokeStyle = gaya.garis;
    ctx.lineWidth = gaya.tebal ?? 1.6;
    ctx.lineJoin = "round";
    ctx.stroke(jalur);
  }
  ctx.restore();
}

function gambarIkonStreak(
  ctx: CanvasRenderingContext2D,
  streak: number,
  x: number,
  y: number,
  ukuran: number,
  warna: string
) {
  const u = ukuran / 24;
  const tingkat = tingkatStreak(streak);
  const api = new Path2D(JALUR_API);
  const bintang = new Path2D(JALUR_BINTANG);
  const bintangKecil = new Path2D(JALUR_BINTANG_KECIL);

  if (tingkat === 0) {
    gambarJalur(ctx, api, x + 1.5 * u, y + 3 * u, u, {
      garis: warna,
      tebal: 1.6,
    });
    return;
  }

  if (tingkat >= 2) {
    gambarJalur(ctx, api, x - 0.5 * u, y + 4.5 * u, 0.6 * u, {
      isi: warna,
      alfa: 0.55,
    });
  }
  if (tingkat >= 3) {
    gambarJalur(ctx, api, x + 12 * u, y + 6.5 * u, 0.5 * u, {
      isi: warna,
      alfa: 0.75,
    });
  }
  gambarJalur(ctx, api, x + 1.5 * u, y + 3 * u, u, { isi: warna });
  if (tingkat >= 4) {
    gambarJalur(ctx, bintang, x + 18.6 * u, y + 1.8 * u, u, { isi: warna });
  }
  if (tingkat >= 5) {
    gambarJalur(ctx, bintangKecil, x + 4.5 * u, y + 0.8 * u, u, {
      isi: warna,
    });
  }
}

function gambarLogo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  ukuran: number
) {
  const u = ukuran / 24;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(u, u);

  ctx.fillStyle = WARNA.primary;
  bentukBulat(ctx, 0, 0, 24, 24, 8);
  ctx.fill();

  ctx.fillStyle = WARNA.amber;
  ctx.beginPath();
  ctx.arc(12, 3.5, 1.2, 0, BULAT);
  ctx.fill();
  ctx.fill(new Path2D("M9 6.5h6l-1.2-1.8h-3.6L9 6.5Z"));
  ctx.fill(new Path2D("M8 7.5h8l1.2 4.5-1.7 6.5H8.5L6.8 12 8 7.5Z"));

  ctx.fillStyle = WARNA.primary;
  ctx.fill(
    new Path2D(
      "M12 10.2c1.1 1.3 1.7 2.4 1.7 3.4a1.7 1.7 0 1 1-3.4 0c0-1 .6-2.1 1.7-3.4Z"
    )
  );

  ctx.fillStyle = WARNA.amber;
  bentukBulat(ctx, 8.5, 19.5, 7, 1.5, 0.75);
  ctx.fill();
  ctx.restore();
}

function gambarStory(
  ctx: CanvasRenderingContext2D,
  data: DataStory,
  keluargaFont: string
) {
  const tulis = (
    teks: string,
    x: number,
    y: number,
    ukuran: number,
    bobot: number,
    warna: string,
    opsi: OpsiTulis = {}
  ) => {
    ctx.font = `${bobot} ${ukuran}px ${keluargaFont}`;
    ctx.fillStyle = warna;
    ctx.textAlign = opsi.rata ?? "left";
    ctx.textBaseline = opsi.dasar ?? "alphabetic";
    ctx.fillText(teks, x, y);
  };

  const lebarTeks = (teks: string, ukuran: number, bobot: number) => {
    ctx.font = `${bobot} ${ukuran}px ${keluargaFont}`;
    return ctx.measureText(teks).width;
  };

  const gambarPil = (
    x: number,
    y: number,
    lebar: number,
    tinggi: number,
    gaya: GayaStatus
  ) => {
    bentukBulat(ctx, x, y, lebar, tinggi, tinggi / 2);
    if (gaya.isi) {
      ctx.fillStyle = gaya.isi;
      ctx.fill();
    }
    if (gaya.garis) {
      ctx.save();
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = gaya.garis;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  };

  ctx.fillStyle = WARNA.primaryDark;
  ctx.fillRect(0, 0, LEBAR, TINGGI);

  gambarLogo(ctx, 96, 176, 64);
  tulis("Jejak Ramadan", 180, 224, 34, 700, WARNA.card);
  tulis(
    data.dalamRamadan ? LABEL_RAMADAN : "Di luar Ramadan",
    984,
    222,
    26,
    500,
    WARNA.mutedOnDark,
    { rata: "right" }
  );

  tulis(
    data.hariKe !== null ? `Hari ke-${data.hariKe}` : "Ringkasan hari ini",
    96,
    360,
    34,
    700,
    WARNA.amber
  );
  tulis(data.hari, 96, 520, 132, 800, WARNA.card);
  tulis(
    `${data.angka} ${data.bulan}`,
    96,
    588,
    44,
    600,
    WARNA.mutedOnDark
  );

  ctx.fillStyle = WARNA.amber;
  ctx.beginPath();
  ctx.arc(858, 392, 132, 0, BULAT);
  ctx.fill();
  gambarIkonStreak(ctx, data.streak, 783, 275, 150, WARNA.ink);
  tulis(String(data.streak), 858, 460, 88, 800, WARNA.ink, {
    rata: "center",
  });
  tulis("beruntun", 858, 498, 26, 700, WARNA.ink, { rata: "center" });

  const kiri = 132;
  const kanan = 948;
  const lebarDalam = kanan - kiri;

  ctx.fillStyle = WARNA.card;
  bentukLengkung(ctx, 64, 800, 952, 660, 476, 48);
  ctx.fill();

  const teksStatus = labelStatusStory(data.status);
  const lebarPil = lebarTeks(teksStatus, 30, 800) + 52;
  const tinggiPil = 54;
  const pilX = 540 - lebarPil / 2;
  const pilY = 854;
  const gayaStatus = GAYA_STATUS[data.status];
  gambarPil(pilX, pilY, lebarPil, tinggiPil, gayaStatus);
  tulis(
    teksStatus,
    540,
    pilY + tinggiPil / 2,
    30,
    800,
    gayaStatus.teks,
    { rata: "center", dasar: "middle" }
  );
  tulis(
    deskripsiStatusStory(data.status),
    540,
    974,
    30,
    600,
    WARNA.muted,
    { rata: "center" }
  );

  const kolom = [
    { teks: labelSholatStory(data), label: "Sholat" },
    { teks: labelPuasaStory(data), label: "Puasa" },
    { teks: String(data.tilawah), label: "Halaman tilawah" },
  ];
  const lebarKolom = lebarDalam / 3;

  ctx.strokeStyle = WARNA.line;
  ctx.lineWidth = 2;
  for (const posisi of [1, 2]) {
    const xGaris = kiri + posisi * lebarKolom;
    ctx.beginPath();
    ctx.moveTo(xGaris, 1048);
    ctx.lineTo(xGaris, 1160);
    ctx.stroke();
  }

  kolom.forEach((item, indeks) => {
    const x = kiri + indeks * lebarKolom + (indeks === 0 ? 0 : 28);
    tulis(item.teks, x, 1108, 72, 800, WARNA.ink);
    tulis(item.label, x, 1152, 28, 600, WARNA.muted);
  });

  ctx.strokeStyle = WARNA.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(kiri, 1198);
  ctx.lineTo(kanan, 1198);
  ctx.stroke();

  tulis("7 hari terakhir", kiri, 1252, 28, 700, WARNA.ink);
  tulis(
    `${hariTercatatStory(data.deret)} hari tercatat`,
    kanan,
    1252,
    24,
    500,
    WARNA.muted,
    { rata: "right" }
  );

  const celah = 10;
  const lebarSel = (lebarDalam - celah * 6) / 7;
  const selY = 1272;
  const selH = 128;

  data.deret.forEach((item, indeks) => {
    const x = kiri + indeks * (lebarSel + celah);
    const gaya = GAYA_STATUS[item.status];
    bentukBulat(ctx, x, selY, lebarSel, selH, 18);
    if (gaya.isi) {
      ctx.fillStyle = gaya.isi;
      ctx.fill();
    }
    if (gaya.garis) {
      ctx.save();
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = gaya.garis;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }
    const tengah = x + lebarSel / 2;
    tulis(item.hari.slice(0, 3), tengah, selY + 42, 24, 600, gaya.teks, {
      rata: "center",
    });
    tulis(String(item.angka), tengah, selY + 86, 40, 800, gaya.teks, {
      rata: "center",
    });
    tulis(labelStatusStory(item.status), tengah, selY + 114, 20, 600, gaya.teks, {
      rata: "center",
    });
  });

  tulis(
    "Catat ibadahmu, hari demi hari.",
    540,
    1618,
    30,
    500,
    WARNA.mutedOnDark,
    { rata: "center" }
  );
}

async function siapkanKeluargaFont(): Promise<string> {
  const keluarga =
    getComputedStyle(document.body).fontFamily.trim() || "sans-serif";
  await document.fonts.ready;
  await Promise.all(
    [400, 500, 600, 700, 800].map((bobot) =>
      document.fonts
        .load(`${bobot} 24px ${keluarga}`)
        .catch(() => [] as FontFace[])
    )
  );
  return keluarga;
}

async function buatBlobStory(data: DataStory): Promise<Blob> {
  const kanvas = document.createElement("canvas");
  kanvas.width = LEBAR;
  kanvas.height = TINGGI;
  const ctx = kanvas.getContext("2d");
  if (!ctx) throw new Error("Kanvas tidak tersedia.");

  const keluargaFont = await siapkanKeluargaFont();
  gambarStory(ctx, data, keluargaFont);

  return new Promise((resolve, reject) => {
    kanvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Gambar story tidak dapat dibuat."));
    }, "image/png");
  });
}

function bisaShareFile(file: File): boolean {
  if (typeof navigator === "undefined") return false;
  if (
    typeof navigator.share !== "function" ||
    typeof navigator.canShare !== "function"
  ) {
    return false;
  }
  try {
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

type StatusStory = "menyiapkan" | "siap" | "gagal";
type GambarStory = { url: string; file: File };

export default function Story({ data }: { data: DataStory }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const urlRef = useRef<string | null>(null);
  const sesiRef = useRef(0);
  const idJudul = useId();

  const [status, setStatus] = useState<StatusStory>("menyiapkan");
  const [gambar, setGambar] = useState<GambarStory | null>(null);
  const [bisaBagikan, setBisaBagikan] = useState(false);
  const [pesan, setPesan] = useState("");

  useEffect(
    () => () => {
      sesiRef.current += 1;
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    []
  );

  async function muat() {
    const sesi = sesiRef.current + 1;
    sesiRef.current = sesi;
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
    setGambar(null);
    setBisaBagikan(false);
    setPesan("");
    setStatus("menyiapkan");

    try {
      const blob = await buatBlobStory(data);
      if (sesi !== sesiRef.current) return;

      const file = new File([blob], `jejak-ramadan-${data.tanggal}.png`, {
        type: "image/png",
      });
      const url = URL.createObjectURL(blob);
      if (sesi !== sesiRef.current) {
        URL.revokeObjectURL(url);
        return;
      }

      urlRef.current = url;
      setGambar({ url, file });
      setBisaBagikan(bisaShareFile(file));
      setStatus("siap");
    } catch {
      if (sesi === sesiRef.current) setStatus("gagal");
    }
  }

  function buka() {
    dialogRef.current?.showModal();
    void muat();
  }

  function tutup() {
    dialogRef.current?.close();
  }

  function saatTutup() {
    sesiRef.current += 1;
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
    setGambar(null);
    setBisaBagikan(false);
    setPesan("");
    setStatus("menyiapkan");
  }

  function saatKlikDialog(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === dialogRef.current) tutup();
  }

  function unduh() {
    if (!gambar) return;
    const tautan = document.createElement("a");
    tautan.href = gambar.url;
    tautan.download = `jejak-ramadan-${data.tanggal}.png`;
    document.body.appendChild(tautan);
    tautan.click();
    tautan.remove();
    setPesan("PNG 1080 × 1920 berhasil diunduh.");
  }

  async function bagikan() {
    if (!gambar) return;
    try {
      await navigator.share({ files: [gambar.file] });
      setPesan("Gambar berhasil dibagikan.");
    } catch (galat) {
      const nama = (galat as { name?: string } | null)?.name;
      if (nama === "AbortError") return;
      setPesan("Gagal membagikan. Coba Unduh PNG.");
    }
  }

  const keterangan =
    status === "menyiapkan"
      ? "Sebentar, gambar 9:16 sedang disusun."
      : status === "gagal"
        ? "Coba lagi untuk membuat ulang gambar."
        : pesan ||
          (bisaBagikan
            ? "PNG 9:16 siap dibagikan atau diunduh."
            : "PNG 9:16 siap diunduh.");

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={buka}
        className="inline-flex min-h-11 w-full shrink-0 items-center justify-center rounded-full bg-primary-dark px-5 text-[13px] font-extrabold text-white transition-opacity hover:opacity-90 active:opacity-80 sm:w-auto"
      >
        Buat story
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={idJudul}
        onClose={saatTutup}
        onClick={saatKlikDialog}
        className="m-auto max-h-[94dvh] w-[92vw] max-w-[460px] overflow-y-auto rounded-card border border-line bg-card p-0 text-ink shadow-card backdrop:bg-primary-dark/75"
      >
        <div className="p-4">
          <div className="flex items-center justify-between gap-2">
            <h2
              id={idJudul}
              className="text-[17px] font-extrabold tracking-[-0.01em]"
            >
              Story hari ini
            </h2>
            <button
              type="button"
              onClick={tutup}
              className="inline-flex min-h-11 items-center justify-center rounded-full px-3 text-[13px] font-semibold text-muted transition-colors hover:bg-bg hover:text-ink"
            >
              Tutup
            </button>
          </div>

          <div className="mt-3 flex justify-center">
            {status === "siap" && gambar ? (
              // eslint-disable-next-line @next/next/no-img-element -- pratinjau blob lokal, bukan aset jaringan
              <img
                src={gambar.url}
                alt={`Pratinjau story ${data.hari}, ${data.angka} ${data.bulan}`}
                width={LEBAR}
                height={TINGGI}
                className="block max-h-[58dvh] w-auto max-w-full rounded-row border border-line object-contain"
              />
            ) : (
              <div
                className={`flex aspect-[9/16] w-full max-w-[280px] items-center justify-center rounded-row px-4 text-center text-[13px] leading-relaxed ${
                  status === "gagal"
                    ? "bg-danger-soft text-danger"
                    : "bg-primary-dark text-muted-on-dark"
                }`}
              >
                {status === "gagal"
                  ? "Gambar gagal dibuat."
                  : "Menyiapkan gambar..."}
              </div>
            )}
          </div>

          {status === "siap" && gambar && (
            <div
              className={`mt-3 grid gap-2 ${
                bisaBagikan ? "grid-cols-2" : "grid-cols-1"
              }`}
            >
              {bisaBagikan && (
                <button
                  type="button"
                  onClick={() => void bagikan()}
                  className="inline-flex min-h-12 items-center justify-center rounded-full bg-primary-dark px-4 text-[14px] font-extrabold text-white transition-opacity hover:opacity-90 active:opacity-80"
                >
                  Bagikan
                </button>
              )}
              <button
                type="button"
                onClick={unduh}
                className={`inline-flex min-h-12 items-center justify-center rounded-full px-4 text-[14px] font-extrabold ${
                  bisaBagikan
                    ? "border border-line bg-card text-ink transition-colors hover:bg-bg"
                    : "bg-primary-dark text-white transition-opacity hover:opacity-90 active:opacity-80"
                }`}
              >
                Unduh PNG
              </button>
            </div>
          )}

          {status === "gagal" && (
            <button
              type="button"
              onClick={() => void muat()}
              className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-primary-dark px-4 text-[14px] font-extrabold text-white transition-opacity hover:opacity-90 active:opacity-80"
            >
              Coba lagi
            </button>
          )}

          <p
            role="status"
            aria-live="polite"
            className="mt-2 min-h-5 text-center text-[12px] leading-relaxed text-muted"
          >
            {keterangan}
          </p>
        </div>
      </dialog>
    </>
  );
}
