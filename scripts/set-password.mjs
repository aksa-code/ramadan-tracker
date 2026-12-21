import { createClient } from "@supabase/supabase-js";

const [email, password] = process.argv.slice(2);

function gagal(pesan) {
  console.error(pesan);
  process.exitCode = 1;
}

async function main() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!email || !password) {
    gagal('Pemakaian: npm run set-password -- <email> "<kata-sandi-baru>"');
    return;
  }

  if (!supabaseUrl || !serviceKey) {
    gagal("Jalankan lewat npm run set-password agar .env.local terbaca.");
    return;
  }

  if (password.length < 6) {
    gagal("Kata sandi minimal 6 karakter.");
    return;
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const target = email.trim().toLowerCase();
  let user = null;

  for (let page = 1; ; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 200,
    });

    if (error) {
      gagal(`Gagal membaca daftar user: ${error.message}`);
      return;
    }

    user = data.users.find((u) => u.email?.toLowerCase() === target) ?? null;
    if (user || data.users.length < 200) break;
  }

  if (!user) {
    gagal(`User ${target} tidak ditemukan.`);
    return;
  }

  const { error } = await supabase.auth.admin.updateUserById(user.id, {
    password,
    email_confirm: true,
  });

  if (error) {
    gagal(`Gagal mengubah kata sandi: ${error.message}`);
    return;
  }

  console.log(`Kata sandi ${target} berhasil diubah.`);
}

await main();
