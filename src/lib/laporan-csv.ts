import { keCsv } from "./csv";
import { JENIS, adalahJenis } from "./jenis";
import type { Ringkasan } from "./hitung";
import type { EntriLengkap } from "./layanan";

/** Isi file unduhan laporan: ringkasan di atas, lalu semua catatan. */
export function csvLaporan(r: { dari: string; sampai: string; ringkasan: Ringkasan; daftar: EntriLengkap[] }, namaDompet: Map<number, string>) {
  const s = r.ringkasan;
  const nama = (id: number | null) => (id ? namaDompet.get(id) ?? "" : "");
  const baris: (string | number | null)[][] = [
    ["Laporan Catatan Usaha", `${r.dari} s/d ${r.sampai}`],
    [],
    ["Uang masuk", s.uangMasuk],
    ["Uang keluar", s.uangKeluar],
    ["Laba kasar", s.labaKasar],
    ["Jumlah pesanan", s.jumlahPesanan],
    ["Barang terjual (pcs)", s.jumlahBungkus],
    ["Omzet pesanan (info penjualan)", s.omzetPesanan],
    ["Dana TikTok masuk", s.danaTiktokMasuk],
    ["Tarik dana (pindah saldo)", s.pindahSaldo],
    ["Biaya tarik dana", s.biayaTarik],
    ["Penyesuaian saldo", s.penyesuaian],
    ["Resi dikirim", s.jumlahResi],
    [],
    ["Tanggal", "Jenis", "Keterangan", "Jumlah", "Biaya", "Pcs", "Dompet", "Ke dompet", "Kurir", "Resi", "Untuk pesanan"],
  ];
  for (const e of [...r.daftar].reverse()) {
    baris.push([
      e.tanggal,
      adalahJenis(e.jenis) ? JENIS[e.jenis].label : e.jenis,
      e.keterangan,
      e.jumlah,
      e.biaya || null,
      e.bungkus ?? null,
      e.jenis === "penjualan" && !e.dompetId ? "Lewat TikTok" : nama(e.dompetId),
      nama(e.dompetTujuanId),
      e.kurir,
      e.resi,
      e.pesanan ? `#${e.pesanan.id} ${e.pesanan.keterangan}` : null,
    ]);
  }
  return keCsv(baris);
}
