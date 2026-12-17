import type { JenisEntri } from "./jenis";

/** Bagian entri yang dipakai untuk menghitung uang. */
export type EntriUang = {
  id: number;
  jenis: string;
  jumlah: number;
  biaya: number;
  bungkus?: number | null;
  dompetId: number | null;
  dompetTujuanId: number | null;
};

export type Gerak = { dompetId: number; ubah: number };

/**
 * Pengaruh satu entri ke saldo dompet. Ini satu-satunya aturan uang di aplikasi:
 * saldo, ringkasan, dan laporan semuanya dihitung dari sini supaya selalu cocok.
 */
export function gerakDompet(e: EntriUang): Gerak[] {
  switch (e.jenis as JenisEntri) {
    case "penjualan":
      // Dibayar langsung (tunai/transfer) → uang masuk. Lewat TikTok → belum ada uang, nanti lewat "Dana TikTok masuk".
      return e.dompetId ? [{ dompetId: e.dompetId, ubah: e.jumlah }] : [];
    case "dana_tiktok":
      return e.dompetId ? [{ dompetId: e.dompetId, ubah: e.jumlah }] : [];
    case "pengeluaran":
    case "belanja_bahan":
      return e.dompetId ? [{ dompetId: e.dompetId, ubah: -e.jumlah }] : [];
    case "tarik_dana": {
      const g: Gerak[] = [];
      if (e.dompetId) g.push({ dompetId: e.dompetId, ubah: -e.jumlah });
      if (e.dompetTujuanId) g.push({ dompetId: e.dompetTujuanId, ubah: e.jumlah - e.biaya });
      return g;
    }
    case "penyesuaian":
      return e.dompetId ? [{ dompetId: e.dompetId, ubah: e.jumlah }] : [];
    default:
      return [];
  }
}

export function hitungSaldo(daftar: EntriUang[]): Map<number, number> {
  const saldo = new Map<number, number>();
  for (const e of daftar) for (const g of gerakDompet(e)) saldo.set(g.dompetId, (saldo.get(g.dompetId) ?? 0) + g.ubah);
  return saldo;
}

export type Ringkasan = {
  uangMasuk: number;
  uangKeluar: number;
  labaKasar: number;
  penyesuaian: number;
  pindahSaldo: number;
  biayaTarik: number;
  omzetPesanan: number;
  omzetLewatTiktok: number;
  jumlahPesanan: number;
  jumlahBungkus: number;
  danaTiktokMasuk: number;
  jumlahResi: number;
  perJenis: Record<string, { banyak: number; total: number }>;
};

/**
 * Ringkasan uang dari sekumpulan entri.
 * - Uang masuk  = pesanan yang dibayar langsung + dana TikTok yang cair.
 * - Uang keluar = pengeluaran + belanja bahan + biaya tarik dana.
 * - Tarik dana hanya memindah uang (bukan pemasukan), dan penyesuaian saldo tidak dihitung ke laba.
 * - Omzet pesanan dihitung terpisah sebagai info penjualan, supaya pesanan TikTok tidak terhitung dua kali.
 */
export function ringkas(daftar: EntriUang[]): Ringkasan {
  const r: Ringkasan = {
    uangMasuk: 0, uangKeluar: 0, labaKasar: 0, penyesuaian: 0, pindahSaldo: 0, biayaTarik: 0,
    omzetPesanan: 0, omzetLewatTiktok: 0, jumlahPesanan: 0, jumlahBungkus: 0, danaTiktokMasuk: 0, jumlahResi: 0,
    perJenis: {},
  };
  for (const e of daftar) {
    const pj = (r.perJenis[e.jenis] ??= { banyak: 0, total: 0 });
    pj.banyak += 1;
    pj.total += e.jumlah;
    switch (e.jenis as JenisEntri) {
      case "penjualan":
        r.omzetPesanan += e.jumlah;
        r.jumlahPesanan += 1;
        r.jumlahBungkus += e.bungkus ?? 0;
        if (e.dompetId) r.uangMasuk += e.jumlah;
        else r.omzetLewatTiktok += e.jumlah;
        break;
      case "dana_tiktok":
        r.uangMasuk += e.jumlah;
        r.danaTiktokMasuk += e.jumlah;
        break;
      case "pengeluaran":
      case "belanja_bahan":
        r.uangKeluar += e.jumlah;
        break;
      case "tarik_dana":
        r.pindahSaldo += e.jumlah;
        r.biayaTarik += e.biaya;
        r.uangKeluar += e.biaya;
        break;
      case "penyesuaian":
        r.penyesuaian += e.jumlah;
        break;
      case "kirim":
        r.jumlahResi += 1;
        break;
    }
  }
  r.labaKasar = r.uangMasuk - r.uangKeluar;
  return r;
}

/** Hari demi hari: masuk, keluar, laba kasar. */
export function ringkasPerHari<T extends EntriUang & { tanggal: string }>(daftar: T[]) {
  const per = new Map<string, T[]>();
  for (const e of daftar) (per.get(e.tanggal) ?? per.set(e.tanggal, []).get(e.tanggal)!).push(e);
  return [...per.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([tanggal, isi]) => ({ tanggal, isi, ringkasan: ringkas(isi) }));
}
