import { keCsv } from "./csv";
import { JENIS, adalahArsip, adalahJenis } from "./jenis";
import type { Ringkasan } from "./hitung";
import type { EntriLengkap } from "./layanan";

/** Isi file unduhan laporan: ringkasan di atas, rincian per kategori, lalu semua catatan. */
export function csvLaporan(
  r: { dari: string; sampai: string; ringkasan: Ringkasan; daftar: EntriLengkap[] },
  namaDompet: Map<number, string>,
  kategori: { id: number; arah: string; nama: string }[] = [],
) {
  const s = r.ringkasan;
  const nama = (id: number | null) => (id ? namaDompet.get(id) ?? "" : "");
  const baris: (string | number | null)[][] = [
    ["Laporan Catatan Usaha", `${r.dari} s/d ${r.sampai}`],
    [],
    ["Uang masuk (usaha)", s.uangMasuk],
    ["Uang keluar (usaha)", s.uangKeluar],
    ["Laba", s.labaKasar],
    ["Tambah modal", s.modal],
    ["Prive (ambil untuk pribadi)", s.prive],
    ["Pindah uang", s.pindahUang],
    ["Biaya pindah uang", s.biayaPindah],
    ["Barang terjual (pcs)", s.barangTerjual],
    ["Penyesuaian saldo", s.penyesuaian],
    [],
    ["Kategori", "Arah", "Banyak", "Jumlah"],
  ];
  for (const k of kategori) {
    const v = s.perKategori[k.id];
    if (v) baris.push([k.nama, k.arah === "masuk" ? "Uang masuk" : "Uang keluar", v.banyak, v.total]);
  }
  baris.push([], ["Tanggal", "Jenis", "Kategori", "Keterangan", "Jumlah", "Biaya", "Pcs", "Dompet", "Ke dompet"]);
  for (const e of [...r.daftar].reverse()) {
    baris.push([
      e.tanggal,
      adalahJenis(e.jenis) ? JENIS[e.jenis].label : e.jenis,
      e.kategoriNama,
      e.jenis === "arsip_resi" ? [e.kurir, e.resi, e.keterangan].filter(Boolean).join(" ") : e.keterangan,
      adalahArsip(e.jenis) ? null : e.jumlah,
      e.biaya || null,
      e.bungkus ?? null,
      nama(e.dompetId),
      nama(e.dompetTujuanId),
    ]);
  }
  return keCsv(baris);
}
