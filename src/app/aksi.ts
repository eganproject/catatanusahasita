"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { ambilDb } from "@/lib/db";
import { catatGagal, cekMasuk, hapusGagal, terkunci } from "@/lib/akun";
import { akhiriSesi, mulaiSesi, wajibMasuk } from "@/lib/sesi";
import { bacaFormEntri, bacaKunci, bacaNamaKategori } from "@/lib/validasi";
import { aturTampilKategori, cocokkanSaldo, gantiNamaKategori, hapusEntri, hapusKategori, simpanEntri, tambahKategori } from "@/lib/layanan";
import { bacaRupiah, rupiah } from "@/lib/uang";
import { hariIni, sahTanggal } from "@/lib/tanggal";

export type Hasil = { galat?: string; pesan?: string } | undefined;

export async function masuk(_: Hasil, form: FormData): Promise<Hasil> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const sandi = String(form.get("sandi") ?? "");
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "lokal";
  const kunci = `${email}|${ip}`;
  if (terkunci(kunci)) return { galat: "Terlalu banyak percobaan. Coba lagi 10 menit lagi." };
  const p = await cekMasuk(ambilDb(), email, sandi);
  if (!p) {
    catatGagal(kunci);
    return { galat: "Email atau kata sandi salah." };
  }
  hapusGagal(kunci);
  await mulaiSesi(p.id);
  redirect("/");
}

export async function keluar() {
  await akhiriSesi();
  redirect("/masuk");
}

export async function simpanEntriAksi(_: Hasil, form: FormData): Promise<Hasil> {
  const p = await wajibMasuk();
  const baca = bacaFormEntri(form);
  if ("galat" in baca) return { galat: baca.galat };
  const idTeks = String(form.get("id") ?? "");
  const id = /^\d+$/.test(idTeks) ? Number(idTeks) : undefined;
  const hasil = await simpanEntri(ambilDb(), p.id, baca.data, id);
  if ("galat" in hasil) return { galat: hasil.galat };
  revalidatePath("/", "layout");
  redirect(`/?tersimpan=${baca.data.jenis}&bulan=${baca.data.tanggal.slice(0, 7)}`);
}

export async function hapusEntriAksi(form: FormData) {
  const p = await wajibMasuk();
  const id = Number(form.get("id"));
  if (Number.isInteger(id)) await hapusEntri(ambilDb(), p.id, id);
  revalidatePath("/", "layout");
  redirect("/?terhapus=1");
}

export async function cocokkanAksi(_: Hasil, form: FormData): Promise<Hasil> {
  const p = await wajibMasuk();
  const sebenarnya: Record<number, number> = {};
  for (const [k, v] of form.entries()) {
    const m = /^saldo_(\d+)$/.exec(k);
    if (!m || typeof v !== "string") continue;
    const angka = bacaRupiah(v);
    if (angka != null) sebenarnya[Number(m[1])] = v.trim().startsWith("-") ? -angka : angka;
  }
  if (!Object.keys(sebenarnya).length) return { galat: "Isi saldo sebenarnya minimal satu dompet." };
  const tgl = String(form.get("tanggal") ?? "");
  const kunci = bacaKunci(String(form.get("kunci") ?? ""));
  const dibuat = await cocokkanSaldo(ambilDb(), p.id, sebenarnya, sahTanggal(tgl) ? tgl : hariIni(), kunci);
  revalidatePath("/", "layout");
  if (!dibuat.length) return { pesan: "Saldo sudah cocok, tidak ada yang perlu disesuaikan." };
  return { pesan: "Disesuaikan: " + dibuat.map((d) => `${d.dompet} ${d.selisih > 0 ? "+" : ""}${rupiah(d.selisih)}`).join(", ") };
}

/** Pengaturan kategori: tambah, ganti nama, sembunyikan/tampilkan, hapus. */
export async function kategoriAksi(_: Hasil, form: FormData): Promise<Hasil> {
  const p = await wajibMasuk();
  const db = ambilDb();
  const aksi = String(form.get("aksi") ?? "");
  const id = Number(form.get("id"));
  let hasil: { galat?: string } = {};
  let pesan = "";
  if (aksi === "tambah") {
    const arah = String(form.get("arah") ?? "");
    if (arah !== "masuk" && arah !== "keluar") return { galat: "Pilih kategori uang masuk atau uang keluar." };
    const n = bacaNamaKategori(String(form.get("nama") ?? ""));
    if ("galat" in n) return { galat: n.galat };
    hasil = await tambahKategori(db, p.id, arah, n.nama);
    pesan = `Kategori "${n.nama}" ditambahkan.`;
  } else if (!Number.isInteger(id)) {
    return { galat: "Kategori tidak ditemukan." };
  } else if (aksi === "ganti") {
    const n = bacaNamaKategori(String(form.get("nama") ?? ""));
    if ("galat" in n) return { galat: n.galat };
    hasil = await gantiNamaKategori(db, p.id, id, n.nama);
    pesan = "Nama kategori diganti.";
  } else if (aksi === "sembunyikan" || aksi === "tampilkan") {
    hasil = await aturTampilKategori(db, p.id, id, aksi === "tampilkan");
    pesan = aksi === "tampilkan" ? "Kategori ditampilkan lagi." : "Kategori disembunyikan.";
  } else if (aksi === "hapus") {
    hasil = await hapusKategori(db, p.id, id);
    pesan = "Kategori dihapus.";
  } else {
    return { galat: "Aksi tidak dikenal." };
  }
  if (hasil.galat) return { galat: hasil.galat };
  revalidatePath("/", "layout");
  return { pesan };
}
