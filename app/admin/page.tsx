import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { bacaSesiAdmin } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { keluarAdmin } from "./actions";
import TombolModerasi from "./tombol-moderasi";

export const metadata: Metadata = { title: "Admin" };
export const instant = false;

type Profil = {
  id: string;
  email: string | null;
  is_premium: boolean;
  created_at: string;
};

type Masukan = {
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

type LogKeamanan = {
  id: string;
  jenis: string;
  email: string | null;
  sukses: boolean;
  ip: string | null;
  user_agent: string | null;
  detail: string | null;
  created_at: string;
};

const FORMAT_WAKTU = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

const LABEL_JENIS: Record<string, string> = {
  logout: "Keluar",
  klaim: "Klaim akses",
  webhook: "Webhook Lynk",
  admin: "Aksi admin",
};

const LABEL_STATUS: Record<string, string> = {
  baru: "Baru",
  disetujui: "Disetujui",
  ditolak: "Ditolak",
};

function waktu(nilai: string): string {
  const tanggal = new Date(nilai);
  if (Number.isNaN(tanggal.getTime())) return "-";
  return FORMAT_WAKTU.format(tanggal);
}

function Badge({
  children,
  nada,
}: {
  children: React.ReactNode;
  nada: "ok" | "muted" | "danger" | "amber";
}) {
  const kelas = {
    ok: "bg-partial text-[#0B3B24]",
    muted: "bg-missed text-muted",
    danger: "bg-danger-soft text-danger",
    amber: "bg-amber-soft text-ink",
  }[nada];
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[12px] font-semibold ${kelas}`}
    >
      {children}
    </span>
  );
}

function KartuKosong({ pesan }: { pesan: string }) {
  return (
    <p className="rounded-row border border-dashed border-line bg-bg px-4 py-5 text-[13px] text-muted">
      {pesan}
    </p>
  );
}

function Bagian({
  judul,
  keterangan,
  children,
}: {
  judul: string;
  keterangan?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-card bg-card p-5 shadow-card">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[16px] font-extrabold tracking-[-0.01em]">
          {judul}
        </h2>
        {keterangan && (
          <span className="text-[12px] text-muted">{keterangan}</span>
        )}
      </div>
      <div className="mt-4 space-y-2">{children}</div>
    </section>
  );
}

export default async function AdminPage() {
  await connection();
  const sesi = await bacaSesiAdmin();
  if (!sesi) redirect("/admin/login");

  const admin = createAdminClient();
  const kolomLog =
    "id, jenis, email, sukses, ip, user_agent, detail, created_at";
  const [profilRes, masukanRes, logLoginRes, logLainRes] = await Promise.all([
    admin
      .from("profiles")
      .select("id, email, is_premium, created_at")
      .order("created_at", { ascending: false }),
    admin
      .from("feedback")
      .select(
        "id, user_id, jenis, pesan, nilai, boleh_dipublikasikan, nama_tampil, status, created_at"
      )
      .order("created_at", { ascending: false }),
    admin
      .from("security_logs")
      .select(kolomLog)
      .eq("jenis", "login")
      .order("created_at", { ascending: false })
      .limit(100),
    admin
      .from("security_logs")
      .select(kolomLog)
      .neq("jenis", "login")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  if (
    profilRes.error ||
    masukanRes.error ||
    logLoginRes.error ||
    logLainRes.error
  ) {
    throw new Error("Gagal memuat data panel admin.");
  }

  const profil = (profilRes.data ?? []) as Profil[];
  const masukan = (masukanRes.data ?? []) as Masukan[];
  const logLogin = (logLoginRes.data ?? []) as LogKeamanan[];
  const logLain = (logLainRes.data ?? []) as LogKeamanan[];

  const emailProfil = new Map(
    profil.map((item) => [item.id, item.email ?? "-"])
  );
  const jumlahPremium = profil.filter((item) => item.is_premium).length;
  const jumlahGratis = profil.length - jumlahPremium;
  const masukanBaru = masukan.filter((item) => item.status === "baru").length;

  const ringkasan = [
    { label: "Total akun", nilai: profil.length },
    { label: "Premium", nilai: jumlahPremium },
    { label: "Gratis", nilai: jumlahGratis },
    { label: "Masukan baru", nilai: masukanBaru },
  ];

  return (
    <main className="mx-auto w-full max-w-[1200px] pb-12 md:px-8 lg:px-12">
      <header className="rounded-b-[32px] bg-primary-dark px-5 pb-8 pt-6 text-white md:mt-6 md:rounded-[32px] md:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[13px] text-muted-on-dark">Panel admin</p>
            <h1 className="mt-1 text-[26px] font-extrabold leading-tight tracking-[-0.02em]">
              Aktivitas &amp; Akun
            </h1>
            <p className="mt-2 text-[13px] text-muted-on-dark">
              Masuk sebagai {sesi.email}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/hari-ini"
              className="tekan inline-flex min-h-11 items-center justify-center rounded-full border border-white/40 px-4 text-[13px] font-semibold text-white hover:bg-white/10"
            >
              Kembali ke aplikasi
            </Link>
            <form action={keluarAdmin}>
              <button
                type="submit"
                className="tekan inline-flex min-h-11 items-center justify-center rounded-full border border-white/40 px-4 text-[13px] font-semibold text-white hover:bg-white/10"
              >
                Keluar
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="space-y-4 px-5 pt-4 md:px-0 md:pt-6">
        <section
          aria-label="Ringkasan"
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          {ringkasan.map((item) => (
            <div
              key={item.label}
              className="rounded-card bg-card p-4 shadow-card"
            >
              <p className="text-[12px] text-muted">{item.label}</p>
              <p className="mt-1 text-[26px] font-extrabold leading-tight tabular-nums">
                {item.nilai}
              </p>
            </div>
          ))}
        </section>

        <Bagian
          judul="Login terbaru"
          keterangan={`${logLogin.length} percobaan tercatat`}
        >
          {logLogin.length === 0 ? (
            <KartuKosong pesan="Belum ada percobaan login yang tercatat." />
          ) : (
            logLogin.map((log) => (
              <article
                key={log.id}
                className="rounded-row border border-line bg-bg px-4 py-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="min-w-0 break-all text-[14px] font-semibold">
                    {log.email ?? "(email tidak terbaca)"}
                  </p>
                  <Badge nada={log.sukses ? "ok" : "danger"}>
                    {log.sukses ? "Berhasil" : "Gagal"}
                  </Badge>
                </div>
                <p className="mt-1 text-[12px] text-muted">
                  {waktu(log.created_at)}
                  {log.ip ? ` · IP ${log.ip}` : ""}
                </p>
                {log.user_agent && (
                  <p className="mt-1 break-all text-[11px] text-muted">
                    {log.user_agent}
                  </p>
                )}
              </article>
            ))
          )}
        </Bagian>

        <Bagian
          judul="Log keamanan"
          keterangan={`${logLain.length} kejadian`}
        >
          {logLain.length === 0 ? (
            <KartuKosong pesan="Belum ada kejadian keamanan yang tercatat." />
          ) : (
            logLain.map((log) => (
              <article
                key={log.id}
                className="rounded-row border border-line bg-bg px-4 py-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[14px] font-semibold">
                    {LABEL_JENIS[log.jenis] ?? log.jenis}
                    {log.detail ? `: ${log.detail}` : ""}
                  </p>
                  <Badge nada={log.sukses ? "ok" : "danger"}>
                    {log.sukses ? "Berhasil" : "Gagal"}
                  </Badge>
                </div>
                <p className="mt-1 text-[12px] text-muted">
                  {waktu(log.created_at)}
                  {log.email ? ` · ${log.email}` : ""}
                  {log.ip ? ` · IP ${log.ip}` : ""}
                </p>
                {log.user_agent && (
                  <p className="mt-1 break-all text-[11px] text-muted">
                    {log.user_agent}
                  </p>
                )}
              </article>
            ))
          )}
        </Bagian>

        <Bagian
          judul="Testimoni & saran"
          keterangan={`${masukan.length} masukan`}
        >
          {masukan.length === 0 ? (
            <KartuKosong pesan="Belum ada testimoni atau saran yang dikirim." />
          ) : (
            masukan.map((item) => (
              <article
                key={item.id}
                className="rounded-row border border-line bg-bg px-4 py-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge nada="amber">
                    {item.jenis === "testimoni" ? "Testimoni" : "Saran"}
                  </Badge>
                  <Badge
                    nada={
                      item.status === "disetujui"
                        ? "ok"
                        : item.status === "ditolak"
                          ? "danger"
                          : "muted"
                    }
                  >
                    {LABEL_STATUS[item.status] ?? item.status}
                  </Badge>
                  {item.nilai !== null && (
                    <span
                      aria-label={`Penilaian ${item.nilai} dari 5`}
                      className="text-[13px] font-semibold text-ink"
                    >
                      {item.nilai}/5
                    </span>
                  )}
                </div>

                <p className="mt-3 whitespace-pre-wrap break-words text-[14px] leading-relaxed text-ink">
                  {item.pesan}
                </p>

                <p className="mt-2 break-all text-[12px] text-muted">
                  {item.boleh_dipublikasikan
                    ? `Boleh dikutip sebagai ${item.nama_tampil || "(tanpa nama)"}`
                    : "Tidak boleh dikutip"}
                  {" · "}
                  {emailProfil.get(item.user_id) ?? "akun tidak ditemukan"}
                  {" · "}
                  {waktu(item.created_at)}
                </p>

                <TombolModerasi id={item.id} />
              </article>
            ))
          )}
        </Bagian>

        <Bagian
          judul="Akun"
          keterangan={`${profil.length} akun terdaftar`}
        >
          {profil.length === 0 ? (
            <KartuKosong pesan="Belum ada akun terdaftar." />
          ) : (
            profil.map((item) => (
              <article
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-row border border-line bg-bg px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="break-all text-[14px] font-semibold">
                    {item.email ?? "(email tidak tersedia)"}
                  </p>
                  <p className="mt-0.5 text-[12px] text-muted">
                    Daftar {waktu(item.created_at)}
                  </p>
                </div>
                <Badge nada={item.is_premium ? "amber" : "muted"}>
                  {item.is_premium ? "Premium" : "Gratis"}
                </Badge>
              </article>
            ))
          )}
        </Bagian>
      </div>
    </main>
  );
}
