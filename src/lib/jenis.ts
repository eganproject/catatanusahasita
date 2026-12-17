/** Jenis catatan di jurnal, urut seperti tombol di layar Catat. */
export const JENIS = {
  penjualan: { label: "Pesanan masuk", ikon: "🛒", ket: "Ada yang beli" },
  kirim: { label: "Kirim resi", ikon: "📦", ket: "Paket sudah dikirim" },
  dana_tiktok: { label: "Dana TikTok masuk", ikon: "💰", ket: "Dana cair di Seller Center" },
  tarik_dana: { label: "Tarik dana", ikon: "🏦", ket: "Saldo TikTok ke rekening" },
  pengeluaran: { label: "Pengeluaran", ikon: "💸", ket: "Ongkir, plastik, iklan, dll" },
  belanja_bahan: { label: "Belanja bahan", ikon: "🧺", ket: "Beli bahan baku" },
  catatan: { label: "Catatan", ikon: "📝", ket: "Catatan bebas" },
  penyesuaian: { label: "Penyesuaian saldo", ikon: "⚖️", ket: "Dari cocokkan saldo" },
} as const;

export type JenisEntri = keyof typeof JENIS;

/** Jenis yang bisa dipilih di layar Catat (penyesuaian dibuat lewat Cocokkan saldo). */
export const JENIS_PILIHAN: JenisEntri[] = [
  "penjualan", "kirim", "dana_tiktok", "tarik_dana", "pengeluaran", "belanja_bahan", "catatan",
];

export function adalahJenis(x: string): x is JenisEntri {
  return Object.prototype.hasOwnProperty.call(JENIS, x);
}

export const DOMPET_BAWAAN = [
  { jenis: "tunai", nama: "Tunai", urutan: 1 },
  { jenis: "rekening", nama: "Rekening / E-wallet", urutan: 2 },
  { jenis: "tiktok", nama: "Saldo TikTok", urutan: 3 },
] as const;

export const KURIR = ["J&T", "JNE", "SiCepat", "SPX (Shopee Express)", "AnterAja", "Pos Indonesia", "Ninja", "GoSend", "GrabExpress"];
