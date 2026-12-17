import { and, asc, desc, eq, gte, inArray, lte, isNotNull } from "drizzle-orm";
import type { Db } from "./db";
import { dompet, entri, type Dompet, type Entri } from "./skema";
import { DOMPET_BAWAAN } from "./jenis";
import { hitungSaldo, ringkas } from "./hitung";
import type { EntriInput } from "./validasi";
import { akhirBulan } from "./tanggal";

export async function daftarDompet(db: Db, uid: number): Promise<Dompet[]> {
  return db.select().from(dompet).where(eq(dompet.penggunaId, uid)).orderBy(asc(dompet.urutan));
}

export async function pastikanDompetBawaan(db: Db, uid: number) {
  const ada = await daftarDompet(db, uid);
  const kurang = DOMPET_BAWAAN.filter((d) => !ada.some((a) => a.jenis === d.jenis));
  if (kurang.length) await db.insert(dompet).values(kurang.map((d) => ({ ...d, penggunaId: uid }))).onConflictDoNothing();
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

/** Simpan entri baru (atau ubah kalau id diisi). Semua dompet & pesanan dicek milik pengguna ini. */
export async function simpanEntri(db: Db, uid: number, input: EntriInput, id?: number): Promise<{ id: number } | { galat: string }> {
  const dompetSaya = await daftarDompet(db, uid);
  const cari = (dId: number | null) => (dId ? dompetSaya.find((d) => d.id === dId) : undefined);
  const tiktok = dompetSaya.find((d) => d.jenis === "tiktok");
  const v = { ...input };

  switch (v.jenis) {
    case "penjualan": {
      if (v.dompetId) {
        const d = cari(v.dompetId);
        if (!d || d.jenis === "tiktok") return { galat: "Pilihan pembayaran tidak dikenal." };
      }
      break;
    }
    case "dana_tiktok":
      if (!tiktok) return { galat: "Dompet Saldo TikTok belum ada." };
      v.dompetId = tiktok.id;
      break;
    case "tarik_dana": {
      if (!tiktok) return { galat: "Dompet Saldo TikTok belum ada." };
      const tujuan = cari(v.dompetTujuanId);
      if (!tujuan || tujuan.jenis === "tiktok") return { galat: "Pilih uangnya masuk ke mana." };
      v.dompetId = tiktok.id;
      break;
    }
    case "pengeluaran":
    case "belanja_bahan":
      if (!cari(v.dompetId)) return { galat: "Pilih uangnya diambil dari mana." };
      break;
    case "kirim":
      if (v.pesananId) {
        const p = await ambilEntri(db, uid, v.pesananId);
        if (!p || p.jenis !== "penjualan") return { galat: "Pesanan tidak ditemukan." };
      }
      break;
  }

  const nilai = {
    tanggal: v.tanggal, jenis: v.jenis, jumlah: v.jumlah, biaya: v.biaya, bungkus: v.bungkus,
    dompetId: v.dompetId, dompetTujuanId: v.dompetTujuanId, pesananId: v.pesananId,
    resi: v.resi, kurir: v.kurir, keterangan: v.keterangan,
  };
  if (id) {
    const lama = await ambilEntri(db, uid, id);
    if (!lama) return { galat: "Catatan tidak ditemukan." };
    if (lama.jenis !== v.jenis) return { galat: "Jenis catatan tidak bisa diganti. Hapus lalu catat ulang." };
    await db.update(entri).set(nilai).where(and(eq(entri.id, id), eq(entri.penggunaId, uid)));
    return { id };
  }
  const [baru] = await db.insert(entri).values({ ...nilai, penggunaId: uid }).returning({ id: entri.id });
  return { id: baru.id };
}

export async function hapusEntri(db: Db, uid: number, id: number): Promise<boolean> {
  const hasil = await db.delete(entri).where(and(eq(entri.id, id), eq(entri.penggunaId, uid))).returning({ id: entri.id });
  return hasil.length > 0;
}

/** "Cocokkan saldo": selisih antara saldo sebenarnya dan saldo di aplikasi dicatat sebagai penyesuaian. */
export async function cocokkanSaldo(db: Db, uid: number, sebenarnya: Record<number, number>, tanggal: string) {
  const { daftar } = await saldoDompet(db, uid);
  const dibuat: { dompet: string; selisih: number }[] = [];
  for (const d of daftar) {
    const asli = sebenarnya[d.id];
    if (asli == null) continue;
    const selisih = asli - d.saldo;
    if (selisih === 0) continue;
    await db.insert(entri).values({
      penggunaId: uid, tanggal, jenis: "penyesuaian", jumlah: selisih, dompetId: d.id,
      keterangan: `Cocokkan saldo ${d.nama}: di aplikasi ${d.saldo}, sebenarnya ${asli}`,
    });
    dibuat.push({ dompet: d.nama, selisih });
  }
  return dibuat;
}

export type EntriLengkap = Entri & {
  pesanan: { id: number; keterangan: string; jumlah: number } | null;
  pengiriman: { id: number; resi: string | null; kurir: string | null } | null;
};

/** Tempelkan info pesanan ke entri kirim, dan info resi ke entri pesanan, supaya alurnya nyambung. */
async function lengkapi(db: Db, uid: number, daftar: Entri[]): Promise<EntriLengkap[]> {
  const idPesanan = [...new Set(daftar.filter((e) => e.jenis === "kirim" && e.pesananId).map((e) => e.pesananId!))];
  const idPenjualan = daftar.filter((e) => e.jenis === "penjualan").map((e) => e.id);
  const pesanan = idPesanan.length
    ? await db.select().from(entri).where(and(eq(entri.penggunaId, uid), inArray(entri.id, idPesanan)))
    : [];
  const kirim = idPenjualan.length
    ? await db.select().from(entri).where(and(eq(entri.penggunaId, uid), eq(entri.jenis, "kirim"), inArray(entri.pesananId, idPenjualan)))
    : [];
  return daftar.map((e) => {
    const p = e.pesananId ? pesanan.find((x) => x.id === e.pesananId) : undefined;
    const k = e.jenis === "penjualan" ? kirim.find((x) => x.pesananId === e.id) : undefined;
    return {
      ...e,
      pesanan: p ? { id: p.id, keterangan: p.keterangan, jumlah: p.jumlah } : null,
      pengiriman: k ? { id: k.id, resi: k.resi, kurir: k.kurir } : null,
    };
  });
}

export async function entriRentang(db: Db, uid: number, dari: string, sampai: string): Promise<EntriLengkap[]> {
  const daftar = await db
    .select()
    .from(entri)
    .where(and(eq(entri.penggunaId, uid), gte(entri.tanggal, dari), lte(entri.tanggal, sampai)))
    .orderBy(desc(entri.tanggal), desc(entri.id));
  return lengkapi(db, uid, daftar);
}

export async function jurnalBulan(db: Db, uid: number, bulan: string) {
  return entriRentang(db, uid, `${bulan}-01`, akhirBulan(bulan));
}

/** Pesanan yang belum punya catatan "Kirim resi". */
export async function pesananBelumKirim(db: Db, uid: number) {
  const sudah = await db
    .select({ pesananId: entri.pesananId })
    .from(entri)
    .where(and(eq(entri.penggunaId, uid), eq(entri.jenis, "kirim"), isNotNull(entri.pesananId)));
  const set = new Set(sudah.map((s) => s.pesananId));
  const semua = await db
    .select()
    .from(entri)
    .where(and(eq(entri.penggunaId, uid), eq(entri.jenis, "penjualan")))
    .orderBy(desc(entri.tanggal), desc(entri.id));
  return semua.filter((p) => !set.has(p.id));
}

export async function laporan(db: Db, uid: number, dari: string, sampai: string) {
  const daftar = await entriRentang(db, uid, dari, sampai);
  return {
    daftar,
    ringkasan: ringkas(daftar),
    resi: daftar.filter((e) => e.jenis === "kirim"),
  };
}
