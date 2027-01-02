import { createAdminClient } from "@/lib/supabase/admin";

export type Profil = {
  id: string;
  email: string | null;
  is_premium: boolean;
  created_at: string;
};

export type Masukan = {
  id: string;
  user_id: string;
  jenis: string;
  pesan: string;
  nilai: number | null;
  boleh_dipublikasikan: boolean;
  nama_tampil: string | null;
  status: string;
  created_at: string;
};

export type LogKeamanan = {
  id: string;
  jenis: string;
  email: string | null;
  sukses: boolean;
  ip: string | null;
  user_agent: string | null;
  detail: string | null;
  created_at: string;
};

const UKURAN_HALAMAN = 1000;
const KOLOM_LOG = "id, jenis, email, sukses, ip, user_agent, detail, created_at";

export const FORMAT_WAKTU = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

export const LABEL_JENIS: Record<string, string> = {
  logout: "Keluar",
  klaim: "Klaim akses",
  webhook: "Webhook Lynk",
  admin: "Aksi admin",
};

export const LABEL_STATUS: Record<string, string> = {
  baru: "Baru",
  disetujui: "Disetujui",
  ditolak: "Ditolak",
};

export function waktu(nilai: string): string {
  const tanggal = new Date(nilai);
  if (Number.isNaN(tanggal.getTime())) return "-";
  return FORMAT_WAKTU.format(tanggal);
}

async function ambilSemua<T>(
  muat: (
    dari: number,
    sampai: number
  ) => PromiseLike<{
    data: T[] | null;
    error: { message?: string } | null;
  }>
): Promise<T[]> {
  const hasil: T[] = [];
  for (let dari = 0; ; dari += UKURAN_HALAMAN) {
    const { data, error } = await muat(dari, dari + UKURAN_HALAMAN - 1);
    if (error) throw new Error("Gagal memuat data panel admin.");
    const batch = data ?? [];
    hasil.push(...batch);
    if (batch.length < UKURAN_HALAMAN) break;
  }
  return hasil;
}

export async function ambilProfil(): Promise<Profil[]> {
  const admin = createAdminClient();
  return ambilSemua<Profil>((dari, sampai) =>
    admin
      .from("profiles")
      .select("id, email, is_premium, created_at")
      .order("created_at", { ascending: false })
      .range(dari, sampai)
  );
}

export async function ambilMasukan(): Promise<Masukan[]> {
  const admin = createAdminClient();
  return ambilSemua<Masukan>((dari, sampai) =>
    admin
      .from("feedback")
      .select(
        "id, user_id, jenis, pesan, nilai, boleh_dipublikasikan, nama_tampil, status, created_at"
      )
      .order("created_at", { ascending: false })
      .range(dari, sampai)
  );
}

export async function ambilLogLogin(): Promise<LogKeamanan[]> {
  const admin = createAdminClient();
  return ambilSemua<LogKeamanan>((dari, sampai) =>
    admin
      .from("security_logs")
      .select(KOLOM_LOG)
      .eq("jenis", "login")
      .order("created_at", { ascending: false })
      .range(dari, sampai)
  );
}

export async function ambilLogKeamanan(): Promise<LogKeamanan[]> {
  const admin = createAdminClient();
  return ambilSemua<LogKeamanan>((dari, sampai) =>
    admin
      .from("security_logs")
      .select(KOLOM_LOG)
      .neq("jenis", "login")
      .order("created_at", { ascending: false })
      .range(dari, sampai)
  );
}
