import type { JenisEntri } from "./jenis";

/** Bagian entri yang dipakai untuk menghitung uang. `sifat` diambil dari kategorinya (usaha, modal, prive). */
export type EntriUang = {
  id: number;
  jenis: string;
  jumlah: number;
  biaya: number;
  bungkus?: number | null;
  dompetId: number | null;
  dompetTujuanId: number | null;
  kategoriId?: number | null;
  sifat?: string | null;
};

export type Gerak = { dompetId: number; ubah: number };

/**
 * Pengaruh satu entri ke saldo dompet. Ini satu-satunya aturan uang di aplikasi:
 * saldo, ringkasan, dan laporan semuanya dihitung dari sini supaya selalu cocok.
 */
export function gerakDompet(e: EntriUang): Gerak[] {
  switch (e.jenis as JenisEntri) {
    case "masuk":
    case "penyesuaian":
      return e.dompetId ? [{ dompetId: e.dompetId, ubah: e.jumlah }] : [];
    case "keluar":
      return e.dompetId ? [{ dompetId: e.dompetId, ubah: -e.jumlah }] : [];
    case "pindah": {
      const g: Gerak[] = [];
      if (e.dompetId) g.push({ dompetId: e.dompetId, ubah: -e.jumlah });
      if (e.dompetTujuanId) g.push({ dompetId: e.dompetTujuanId, ubah: e.jumlah - e.biaya });
      return g;
    }
    default:
      // Arsip catatan lama: tidak ada uang
      return [];
  }
}

export function hitungSaldo(daftar: EntriUang[]): Map<number, number> {
  const saldo = new Map<number, number>();
  for (const e of daftar) for (const g of gerakDompet(e)) saldo.set(g.dompetId, (saldo.get(g.dompetId) ?? 0) + g.ubah);
  return saldo;
}

export type Ringkasan = {
  /** Uang masuk usaha (hasil jualan dan kategori usaha lain). */
  uangMasuk: number;
  /** Uang keluar usaha + biaya pindah uang. */
  uangKeluar: number;
  /** Laba usaha = uang masuk − uang keluar. Modal dan prive tidak ikut. */
  labaKasar: number;
  modal: number;
  prive: number;
  penyesuaian: number;
  pindahUang: number;
  biayaPindah: number;
  barangTerjual: number;
  /** Per kategori (id kategori → banyak & total). */
  perKategori: Record<number, { banyak: number; total: number }>;
};

/**
 * Ringkasan uang dari sekumpulan entri.
 * - Uang masuk  = uang masuk berkategori usaha (misalnya Hasil jualan).
 * - Uang keluar = uang keluar berkategori usaha + biaya pindah uang.
 * - Laba        = uang masuk − uang keluar.
 * - Tambah modal dan Prive dicatat terpisah: mengubah saldo, tapi tidak mengubah laba.
 * - Pindah uang hanya memindah saldo, dan penyesuaian tidak dihitung ke laba.
 * Selalu berlaku: perubahan total saldo = laba + modal − prive + penyesuaian.
 */
export function ringkas(daftar: EntriUang[]): Ringkasan {
  const r: Ringkasan = {
    uangMasuk: 0, uangKeluar: 0, labaKasar: 0, modal: 0, prive: 0, penyesuaian: 0,
    pindahUang: 0, biayaPindah: 0, barangTerjual: 0, perKategori: {},
  };
  for (const e of daftar) {
    if (e.kategoriId != null && (e.jenis === "masuk" || e.jenis === "keluar")) {
      const pk = (r.perKategori[e.kategoriId] ??= { banyak: 0, total: 0 });
      pk.banyak += 1;
      pk.total += e.jumlah;
    }
    switch (e.jenis as JenisEntri) {
      case "masuk":
        if (e.sifat === "modal") r.modal += e.jumlah;
        else {
          r.uangMasuk += e.jumlah;
          r.barangTerjual += e.bungkus ?? 0;
        }
        break;
      case "keluar":
        if (e.sifat === "prive") r.prive += e.jumlah;
        else r.uangKeluar += e.jumlah;
        break;
      case "pindah":
        r.pindahUang += e.jumlah;
        r.biayaPindah += e.biaya;
        r.uangKeluar += e.biaya;
        break;
      case "penyesuaian":
        r.penyesuaian += e.jumlah;
        break;
    }
  }
  r.labaKasar = r.uangMasuk - r.uangKeluar;
  return r;
}

/** Hari demi hari: masuk, keluar, laba. */
export function ringkasPerHari<T extends EntriUang & { tanggal: string }>(daftar: T[]) {
  const per = new Map<string, T[]>();
  for (const e of daftar) (per.get(e.tanggal) ?? per.set(e.tanggal, []).get(e.tanggal)!).push(e);
  return [...per.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([tanggal, isi]) => ({ tanggal, isi, ringkasan: ringkas(isi) }));
}
