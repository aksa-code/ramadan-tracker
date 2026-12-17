// scripts/check-env.mjs
// Jalankan dari root proyek:
//   node --env-file=.env.local scripts/check-env.mjs
// Skrip ini TIDAK pernah mencetak nilai variabel, hanya hasil pemeriksaan.

const env = process.env;
let gagal = 0;
const ok = (m) => console.log(`  OK     ${m}`);
const cek = (m) => console.log(`  CEK    ${m}`);
const bad = (m) => {
  gagal++;
  console.log(`  GAGAL  ${m}`);
};

const placeholder = (v) => /isi-|xxxx|placeholder|your[-_]|example/i.test(v);

function jwtRole(v) {
  try {
    const bagian = v.split(".")[1];
    const json = Buffer.from(
      bagian.replace(/-/g, "+").replace(/_/g, "/"),
      "base64"
    ).toString("utf8");
    return JSON.parse(json).role ?? null;
  } catch {
    return null;
  }
}

// 1) NEXT_PUBLIC_SUPABASE_URL
console.log("NEXT_PUBLIC_SUPABASE_URL");
const url = env.NEXT_PUBLIC_SUPABASE_URL;
if (!url) bad("belum diisi");
else if (placeholder(url)) bad("masih berisi placeholder");
else if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url))
  bad(
    "bentuk salah: harus https://<ref>.supabase.co, tanpa garis miring di akhir dan tanpa /rest/v1"
  );
else ok("bentuk benar");

// 2) NEXT_PUBLIC_SUPABASE_ANON_KEY (publishable key)
console.log("NEXT_PUBLIC_SUPABASE_ANON_KEY");
const anon = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!anon) bad("belum diisi");
else if (placeholder(anon)) bad("masih berisi placeholder");
else if (anon.startsWith("sb_secret_"))
  bad("ini SECRET key. Di sini harus publishable key");
else if (anon.startsWith("sb_publishable_")) ok("publishable key");
else if (anon.startsWith("eyJ")) {
  const role = jwtRole(anon);
  if (role === "anon") ok("legacy anon key");
  else bad(`JWT ini berperan "${role}", bukan "anon"`);
} else bad("format tidak dikenali (harus sb_publishable_... atau eyJ...)");

// 3) SUPABASE_SERVICE_ROLE_KEY (secret key)
console.log("SUPABASE_SERVICE_ROLE_KEY");
const svc = env.SUPABASE_SERVICE_ROLE_KEY;
if (env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY)
  bad("jangan diawali NEXT_PUBLIC_: kunci rahasia akan terkirim ke browser");
if (!svc) bad("belum diisi");
else if (placeholder(svc)) bad("masih berisi placeholder");
else if (svc === anon) bad("sama dengan anon/publishable key");
else if (svc.startsWith("sb_publishable_"))
  bad("ini PUBLISHABLE key. Di sini harus secret key");
else if (svc.startsWith("sb_secret_")) ok("secret key");
else if (svc.startsWith("eyJ")) {
  const role = jwtRole(svc);
  if (role === "service_role") ok("legacy service_role key");
  else bad(`JWT ini berperan "${role}", bukan "service_role"`);
} else bad("format tidak dikenali (harus sb_secret_... atau eyJ...)");

// 4) Opsional
console.log("Opsional");
if (!env.LYNK_MERCHANT_KEY)
  cek("LYNK_MERCHANT_KEY belum diisi (baru perlu saat memasang webhook)");
else ok("LYNK_MERCHANT_KEY terisi");
if (!env.NEXT_PUBLIC_LYNK_URL)
  cek("NEXT_PUBLIC_LYNK_URL belum diisi (tombol Buka Premium akan disembunyikan)");
else if (!env.NEXT_PUBLIC_LYNK_URL.startsWith("https://"))
  bad("NEXT_PUBLIC_LYNK_URL harus diawali https://");
else ok("NEXT_PUBLIC_LYNK_URL terisi");

// 5) Tes koneksi (hanya jika pemeriksaan bentuk di atas lolos)
async function hit(path, key) {
  const headers = { apikey: key };
  if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`;
  try {
    const r = await fetch(`${url}${path}`, {
      headers,
      signal: AbortSignal.timeout(10000),
    });
    return r.status;
  } catch {
    return "tidak bisa terhubung";
  }
}

if (gagal === 0) {
  console.log("Tes koneksi ke Supabase");
  const s = await hit("/auth/v1/settings", anon);
  if (s === 200) ok("URL dan publishable key diterima");
  else bad(`auth membalas: ${s}. Periksa URL dan publishable key`);

  for (const tabel of ["profiles", "purchases", "daily_logs"]) {
    const t = await hit(`/rest/v1/${tabel}?select=*&limit=0`, svc);
    if (t === 200) ok(`secret key valid dan tabel ${tabel} ada`);
    else if (t === 404)
      bad(`tabel ${tabel} tidak ditemukan: jalankan supabase/schema.sql di SQL Editor`);
    else if (t === 401 || t === 403)
      bad(`secret key ditolak (${t}) saat membaca ${tabel}`);
    else bad(`${tabel} membalas: ${t}`);
  }
} else {
  console.log("Tes koneksi dilewati: perbaiki yang GAGAL dulu.");
}

console.log(gagal === 0 ? "\nSemua pemeriksaan lolos." : `\n${gagal} masalah ditemukan.`);
process.exit(gagal === 0 ? 0 : 1);