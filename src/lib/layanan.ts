import { and, asc, desc, eq, gte, lte, ne, sql } from "drizzle-orm";
import type { Db } from "./db";
import { dompet, entri, kategori, type Dompet, type Entri, type Kategori } from "./skema";
import { DOMPET_BAWAAN, KATEGORI_BAWAAN, adalahArsip, kategoriTerkunci, type Arah } from "./jenis";
import { hitungSaldo, ringkas } from "./hitung";
import type { EntriInput } from "./validasi";
import { akhirBulan } from "./tanggal";
import { rupiah } from "./uang";

export async function daftarDompet(db: Db, uid: number): Promise<Dompet[]> {
  return db.select().from(dompet).where(eq(dompet.penggunaId, uid)).orderBy(asc(dompet.urutan));
}

/** Semua kategori milik pengguna, urut per arah. `semua=false` menyembunyikan yang disembunyikan. */
export async function daftarKategori(db: Db, uid: number, semua = true): Promise<Kategori[]> {
  const syarat = semua ? eq(kategori.penggunaId, uid) : and(eq(kategori.penggunaId, uid), eq(kategori.tersembunyi, false));
  return db.select().from(kategori).where(syarat).orderBy(asc(kategori.arah), asc(kategori.urutan), asc(kategori.id));
}

/** Akun baru (dari skrip buat-akun): dompet dan kategori bawaan dibuat sekali. */
export async function pastikanDompetBawaan(db: Db, uid: number) {
  const ada = await daftarDompet(db, uid);
  const kurang = DOMPET_BAWAAN.filter((d) => !ada.some((a) => a.jenis === d.jenis));
  if (kurang.length) await db.insert(dompet).values(kurang.map((d) => ({ ...d, penggunaId: uid }))).onConflictDoNothing();
  const adaKat = await db.select({ kode: kategori.kode }).from(kategori).where(eq(kategori.penggunaId, uid));
  const kurangKat = KATEGORI_BAWAAN.filter((k) => !adaKat.some((a) => a.kode === k.kode));
  if (kurangKat.length) await db.insert(kategori).values(kurangKat.map((k) => ({ ...k, penggunaId: uid }))).onConflictDoNothing();
}

export async function saldoDompet(db: Db, uid: number) {
  const semua = await db
    .select({ id: entri.id, jenis: entri.jenis, jumlah: entri.jumlah, biaya: entri.biaya, dompetId: entri.dompetId, dompetTujuanId: entri.dompetTujuanId })
    .from(entri)
    .where(eq(entri.penggunaId, uid));
  const saldo = hitungSaldo(semua);
  const daftar = (await daftarDompet(db, uid)).map((d) => ({ ...d, saldo: saldo.get(d.id) ?? 0 }));
  return { daftar, total: daftar.reduce((s, d) => s + d.saldo, 0) };
}

export async function ambilEntri(db: Db, uid: number, id: number): Promise<Entri | null> {
  const [e] = await db.select().from(entri).where(and(eq(entri.id, id), eq(entri.penggunaId, uid)));
  return e ?? null;
}

/** Simpan entri baru (atau ubah kalau id diisi). Dompet dan kategori dicek milik pengguna ini. */
export async function simpanEntri(db: Db, uid: number, input: EntriInput, id?: number): Promise<{ id: number } | { galat: string }> {
  const lama = id ? await ambilEntri(db, uid, id) : null;
  if (id && !lama) return { galat: "Catatan tidak ditemukan." };
  if (lama && adalahArsip(lama.jenis)) return { galat: "Catatan lama (arsip) tidak bisa diubah. Hapus saja kalau tidak perlu." };
  if (lama && lama.jenis !== input.jenis) return { galat: "Jenis catatan tidak bisa diganti. Hapus lalu catat ulang." };

  const dompetSaya = await daftarDompet(db, uid);
  const cari = (dId: number | null) => (dId ? dompetSaya.find((d) => d.id === dId) : undefined);
  const asal = cari(input.dompetId);

  if (input.jenis === "masuk" || input.jenis === "keluar") {
    if (!asal) return { galat: input.jenis === "masuk" ? "Pilih uangnya masuk ke mana." : "Pilih uangnya diambil dari mana." };
    const [k] = input.kategoriId
      ? await db.select().from(kategori).where(and(eq(kategori.id, input.kategoriId), eq(kategori.penggunaId, uid)))
      : [];
    if (!k || k.arah !== input.jenis) return { galat: "Kategori tidak dikenal." };
    if (k.tersembunyi && lama?.kategoriId !== k.id) return { galat: "Kategori itu sedang disembunyikan." };
  }
  if (input.jenis === "pindah") {
    const tujuan = cari(input.dompetTujuanId);
    if (!asal) return { galat: "Pilih uangnya dipindah dari mana." };
    if (!tujuan) return { galat: "Pilih uangnya dipindah ke mana." };
    if (asal.id === tujuan.id) return { galat: "Dompet asal dan tujuan tidak boleh sama." };
    // Cegah salah ketik atau salah arah: saldo asal tidak boleh jadi minus karena pindahan ini.
    const { daftar } = await saldoDompet(db, uid);
    const sekarang = (daftar.find((d) => d.id === asal.id)?.saldo ?? 0) + (lama && lama.dompetId === asal.id ? lama.jumlah : 0);
    if (input.jumlah > sekarang) {
      return { galat: `Saldo ${asal.nama} di aplikasi tinggal ${rupiah(sekarang)}, kurang untuk dipindah. Cek lagi jumlahnya, atau samakan saldo dulu.` };
    }
  }

  const nilai = {
    tanggal: input.tanggal, jenis: input.jenis, jumlah: input.jumlah, biaya: input.biaya,
    bungkus: input.jenis === "masuk" ? input.bungkus : null,
    dompetId: input.dompetId, dompetTujuanId: input.jenis === "pindah" ? input.dompetTujuanId : null,
    kategoriId: input.jenis === "pindah" ? null : input.kategoriId,
    keterangan: input.keterangan,
  };
  if (id) {
    await db.update(entri).set(nilai).where(and(eq(entri.id, id), eq(entri.penggunaId, uid)));
    return { id };
  }
  const [baru] = await db
    .insert(entri)
    .values({ ...nilai, penggunaId: uid, kunci: input.kunci })
    .onConflictDoNothing()
    .returning({ id: entri.id });
  if (baru) return { id: baru.id };
  // Kunci yang sama sudah tersimpan (tombol Simpan tertekan dua kali): pakai catatan yang sudah ada.
  const [sudah] = await db.select({ id: entri.id }).from(entri).where(and(eq(entri.penggunaId, uid), eq(entri.kunci, input.kunci ?? "")));
  return sudah ? { id: sudah.id } : { galat: "Gagal menyimpan. Coba lagi, ya." };
}

export async function hapusEntri(db: Db, uid: number, id: number): Promise<boolean> {
  const hasil = await db.delete(entri).where(and(eq(entri.id, id), eq(entri.penggunaId, uid))).returning({ id: entri.id });
  return hasil.length > 0;
}

/**
 * "Samakan saldo": selisih antara saldo sebenarnya dan saldo di aplikasi dicatat sebagai penyesuaian.
 * Berjalan dalam satu transaksi; kunci form mencegah penyesuaian dobel kalau tombol tertekan dua kali.
 */
export async function cocokkanSaldo(db: Db, uid: number, sebenarnya: Record<number, number>, tanggal: string, kunci: string | null = null) {
  return db.transaction(async (tx) => {
    // Kunci baris dompet pengguna ini supaya dua permintaan bersamaan tidak menghitung selisih yang sama
    await tx.execute(sql`SELECT id FROM dompet WHERE pengguna_id = ${uid} FOR UPDATE`);
    const { daftar } = await saldoDompet(tx as unknown as Db, uid);
    const dibuat: { dompet: string; selisih: number }[] = [];
    for (const d of daftar) {
      const asli = sebenarnya[d.id];
      if (asli == null) continue;
      const selisih = asli - d.saldo;
      if (selisih === 0) continue;
      const [baru] = await tx
        .insert(entri)
        .values({
          penggunaId: uid, tanggal, jenis: "penyesuaian", jumlah: selisih, dompetId: d.id,
          keterangan: `Samakan saldo ${d.nama}: di aplikasi ${rupiah(d.saldo)}, sebenarnya ${rupiah(asli)}`,
          kunci: kunci ? `${kunci}-${d.id}` : null,
        })
        .onConflictDoNothing()
        .returning({ id: entri.id });
      if (baru) dibuat.push({ dompet: d.nama, selisih });
    }
    return dibuat;
  });
}

export type EntriLengkap = Entri & { kategoriNama: string | null; sifat: string | null };

export async function entriRentang(db: Db, uid: number, dari: string, sampai: string): Promise<EntriLengkap[]> {
  const baris = await db
    .select({ e: entri, kategoriNama: kategori.nama, sifat: kategori.sifat })
    .from(entri)
    .leftJoin(kategori, eq(kategori.id, entri.kategoriId))
    .where(and(eq(entri.penggunaId, uid), gte(entri.tanggal, dari), lte(entri.tanggal, sampai)))
    .orderBy(desc(entri.tanggal), desc(entri.id));
  return baris.map((b) => ({ ...b.e, kategoriNama: b.kategoriNama, sifat: b.sifat }));
}

export async function jurnalBulan(db: Db, uid: number, bulan: string) {
  return entriRentang(db, uid, `${bulan}-01`, akhirBulan(bulan));
}

export async function laporan(db: Db, uid: number, dari: string, sampai: string) {
  const daftar = await entriRentang(db, uid, dari, sampai);
  return { daftar, ringkasan: ringkas(daftar) };
}

/* ---------- Kategori (diatur pengguna di halaman Pengaturan) ---------- */

async function ambilKategori(db: Db, uid: number, id: number) {
  const [k] = await db.select().from(kategori).where(and(eq(kategori.id, id), eq(kategori.penggunaId, uid)));
  return k ?? null;
}

async function namaSudahAda(db: Db, uid: number, arah: string, nama: string, kecuali?: number) {
  const syarat = [eq(kategori.penggunaId, uid), eq(kategori.arah, arah), sql`lower(${kategori.nama}) = lower(${nama})`];
  if (kecuali) syarat.push(ne(kategori.id, kecuali));
  const [ada] = await db.select({ id: kategori.id }).from(kategori).where(and(...syarat));
  return !!ada;
}

export async function tambahKategori(db: Db, uid: number, arah: Arah, nama: string): Promise<{ galat?: string }> {
  if (await namaSudahAda(db, uid, arah, nama)) return { galat: "Kategori dengan nama itu sudah ada." };
  const [akhir] = await db
    .select({ urutan: sql<number>`coalesce(max(${kategori.urutan}), 0)` })
    .from(kategori)
    .where(and(eq(kategori.penggunaId, uid), eq(kategori.arah, arah), eq(kategori.sifat, "usaha")));
  await db.insert(kategori).values({ penggunaId: uid, arah, nama, sifat: "usaha", urutan: Number(akhir?.urutan ?? 0) + 1 });
  return {};
}

export async function gantiNamaKategori(db: Db, uid: number, id: number, nama: string): Promise<{ galat?: string }> {
  const k = await ambilKategori(db, uid, id);
  if (!k) return { galat: "Kategori tidak ditemukan." };
  if (kategoriTerkunci(k)) return { galat: "Kategori ini bawaan dan tidak bisa diganti namanya." };
  if (await namaSudahAda(db, uid, k.arah, nama, k.id)) return { galat: "Kategori dengan nama itu sudah ada." };
  await db.update(kategori).set({ nama }).where(eq(kategori.id, k.id));
  return {};
}

/** Sembunyikan atau tampilkan lagi. Minimal satu kategori usaha per arah harus tetap tampil. */
export async function aturTampilKategori(db: Db, uid: number, id: number, tampil: boolean): Promise<{ galat?: string }> {
  const k = await ambilKategori(db, uid, id);
  if (!k) return { galat: "Kategori tidak ditemukan." };
  if (kategoriTerkunci(k)) return { galat: "Kategori ini bawaan dan selalu tampil." };
  if (!tampil) {
    const tampilLain = (await daftarKategori(db, uid, false)).filter((x) => x.arah === k.arah && x.sifat === "usaha" && x.id !== k.id);
    if (!tampilLain.length) return { galat: "Harus ada minimal satu kategori usaha yang tampil." };
  }
  await db.update(kategori).set({ tersembunyi: !tampil }).where(eq(kategori.id, k.id));
  return {};
}

/** Hapus hanya kalau belum pernah dipakai. Yang sudah dipakai cukup disembunyikan supaya catatan lama tetap utuh. */
export async function hapusKategori(db: Db, uid: number, id: number): Promise<{ galat?: string }> {
  const k = await ambilKategori(db, uid, id);
  if (!k) return { galat: "Kategori tidak ditemukan." };
  if (kategoriTerkunci(k)) return { galat: "Kategori ini bawaan dan tidak bisa dihapus." };
  const [dipakai] = await db.select({ id: entri.id }).from(entri).where(and(eq(entri.penggunaId, uid), eq(entri.kategoriId, k.id))).limit(1);
  if (dipakai) return { galat: "Kategori ini sudah dipakai di catatan. Sembunyikan saja supaya catatan lama tetap utuh." };
  if (!k.tersembunyi) {
    const tampilLain = (await daftarKategori(db, uid, false)).filter((x) => x.arah === k.arah && x.sifat === "usaha" && x.id !== k.id);
    if (!tampilLain.length) return { galat: "Harus ada minimal satu kategori usaha yang tampil." };
  }
  await db.delete(kategori).where(eq(kategori.id, k.id));
  return {};
}
