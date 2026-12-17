import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { SHOLAT, normalisasiCatatan } from "@/lib/ibadah";
import { tanggalHariIni } from "@/lib/tanggal";

function amanCsv(nilai: string | number | boolean): string {
  let teks = String(nilai);
  if (/^[=+\-@]/.test(teks)) teks = "'" + teks;
  if (/[",\n\r]/.test(teks)) return `"${teks.replace(/"/g, '""')}"`;
  return teks;
}

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profil, error: profilErr } = await supabase
    .from("profiles")
    .select("is_premium")
    .eq("id", user.id)
    .maybeSingle();

  if (profilErr) {
    return NextResponse.json({ error: "Gagal memuat data." }, { status: 500 });
  }

  if (profil?.is_premium !== true) {
    return NextResponse.json({ error: "Akses premium diperlukan." }, { status: 403 });
  }

  const { data, error } = await supabase
    .from("daily_logs")
    .select("log_date,prayers,fasting,tilawah_pages,note")
    .eq("user_id", user.id)
    .order("log_date", { ascending: true });

  if (error) {
    return NextResponse.json({ error: "Gagal memuat data." }, { status: 500 });
  }

  const header = [
    "tanggal",
    ...SHOLAT.map((s) => s.kunci),
    "puasa",
    "tilawah_halaman",
    "catatan",
  ];

  const baris = (data ?? []).map((row) => {
    const c = normalisasiCatatan(row);
    return [
      row.log_date as string,
      ...SHOLAT.map((s) => (c.prayers[s.kunci] ? "1" : "0")),
      c.fasting ? "1" : "0",
      c.tilawah_pages,
      c.note,
    ]
      .map(amanCsv)
      .join(",");
  });

  const csv = "\uFEFF" + [header.join(","), ...baris].join("\n");
  const nama = `rekap-ramadan-${tanggalHariIni()}.csv`;

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${nama}"`,
    },
  });
}
