import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import type { Db } from "./db";
import { pengguna } from "./skema";
import { pastikanDompetBawaan } from "./layanan";

export async function buatAkun(db: Db, email: string, nama: string, sandi: string) {
  const e = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+$/.test(e)) throw new Error("Email tidak valid");
  if (sandi.length < 8) throw new Error("Kata sandi minimal 8 karakter");
  const hashSandi = await bcrypt.hash(sandi, 12);
  const [p] = await db.insert(pengguna).values({ email: e, nama: nama.trim() || e, hashSandi }).returning({ id: pengguna.id });
  await pastikanDompetBawaan(db, p.id);
  return p.id;
}

export async function gantiSandi(db: Db, email: string, sandi: string) {
  if (sandi.length < 8) throw new Error("Kata sandi minimal 8 karakter");
  const hashSandi = await bcrypt.hash(sandi, 12);
  const r = await db.update(pengguna).set({ hashSandi }).where(eq(pengguna.email, email.trim().toLowerCase())).returning({ id: pengguna.id });
  if (!r.length) throw new Error("Akun tidak ditemukan");
}

// Hash palsu supaya waktu cek sama walau email tidak terdaftar
let hashPalsu: string | null = null;

export async function cekMasuk(db: Db, email: string, sandi: string) {
  const [p] = await db.select().from(pengguna).where(eq(pengguna.email, email.trim().toLowerCase()));
  hashPalsu ??= await bcrypt.hash("bukan-sandi-siapa-pun", 12);
  const cocok = await bcrypt.compare(sandi, p?.hashSandi ?? hashPalsu);
  return p && cocok ? { id: p.id, nama: p.nama } : null;
}

export async function ambilPengguna(db: Db, id: number) {
  const [p] = await db.select({ id: pengguna.id, nama: pengguna.nama, email: pengguna.email }).from(pengguna).where(eq(pengguna.id, id));
  return p ?? null;
}

// Batasi percobaan masuk yang salah (disimpan di memori proses)
const gagal = new Map<string, { kali: number; sampai: number }>();
export function terkunci(kunci: string, sekarang = Date.now()) {
  const g = gagal.get(kunci);
  return !!g && g.kali >= 5 && g.sampai > sekarang;
}
export function catatGagal(kunci: string, sekarang = Date.now()) {
  const g = gagal.get(kunci);
  const kali = g && g.sampai > sekarang ? g.kali + 1 : 1;
  gagal.set(kunci, { kali, sampai: sekarang + 10 * 60_000 });
}
export function hapusGagal(kunci: string) {
  gagal.delete(kunci);
}
