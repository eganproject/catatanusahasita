/**
 * Buat akun pemilik toko. Dompet (Tunai, Rekening/E-wallet, Saldo TikTok) dan kategori bawaan dibuat otomatis saat pertama masuk.
 * Pakai:       npm run buat-akun -- email@contoh.com "Usaha Bu Ani"
 * Ganti sandi: npm run buat-akun -- email@contoh.com --ganti-sandi
 * Kata sandi ditanyakan di layar (tidak tersimpan di riwayat terminal).
 */
import { existsSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import pg from "pg";
import bcrypt from "bcryptjs";

if (existsSync(".env")) process.loadEnvFile(".env");

async function tanya(teks) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const j = await rl.question(teks);
  rl.close();
  return j;
}

const [emailMentah, nama] = process.argv.slice(2);
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL belum diisi (cek file .env)");
if (!emailMentah || !/^[^\s@]+@[^\s@]+$/.test(emailMentah.trim())) {
  console.error('Contoh: npm run buat-akun -- email@contoh.com "Usaha Bu Ani"');
  process.exit(1);
}
const email = emailMentah.trim().toLowerCase();
const sandi = process.env.SANDI_AWAL || (await tanya("Kata sandi (min. 8 karakter): "));
if (sandi.length < 8) {
  console.error("Kata sandi minimal 8 karakter.");
  process.exit(1);
}
const hash = await bcrypt.hash(sandi, 12);
const c = new pg.Client({ connectionString: url });
await c.connect();
try {
  if (nama === "--ganti-sandi") {
    const r = await c.query("UPDATE pengguna SET hash_sandi = $1 WHERE email = $2", [hash, email]);
    console.log(r.rowCount ? "Kata sandi diganti." : "Akun tidak ditemukan.");
  } else {
    await c.query("INSERT INTO pengguna (email, nama, hash_sandi) VALUES ($1, $2, $3)", [email, (nama ?? "").trim() || email, hash]);
    console.log(`Akun ${email} dibuat. Silakan masuk di aplikasi.`);
  }
} catch (e) {
  console.error(e.code === "23505" ? "Email itu sudah terdaftar." : e.message);
  process.exitCode = 1;
} finally {
  await c.end();
}
