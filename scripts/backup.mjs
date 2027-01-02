import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey) {
  console.error("NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diisi.");
  process.exit(1);
}

const TABLES = [
  "profiles",
  "daily_logs",
  "purchases",
  "user_settings",
  "feedback",
  "security_logs",
];
const PAGE_SIZE = 1000;

async function fetchTable(table) {
  const rows = [];
  let offset = 0;

  while (true) {
    const end = offset + PAGE_SIZE - 1;
    const res = await fetch(`${supabaseUrl}/rest/v1/${table}?select=*`, {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        Range: `${offset}-${end}`,
        Prefer: "count=exact",
      },
    });

    if (res.status === 404 && table === "feedback") {
      return null;
    }

    if (!res.ok) {
      throw new Error(`Gagal mengambil ${table}: HTTP ${res.status}`);
    }

    const batch = await res.json();
    if (!Array.isArray(batch)) break;
    rows.push(...batch);
    if (batch.length < PAGE_SIZE) break;
    offset += PAGE_SIZE;
  }

  return rows;
}

async function main() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const outDir = join(process.cwd(), "backups", timestamp);
  await mkdir(outDir, { recursive: true });

  for (const table of TABLES) {
    const data = await fetchTable(table);
    if (data === null) continue;
    await writeFile(join(outDir, `${table}.json`), JSON.stringify(data, null, 2), "utf8");
  }

  console.log(`Backup selesai: backups/${timestamp}`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
