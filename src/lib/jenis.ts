/**
 * Jenis catatan di jurnal. Hanya tiga yang dipilih di layar Catat: uang masuk, uang keluar, pindah uang.
 * Penyesuaian dibuat oleh Samakan saldo. Jenis arsip_* adalah catatan lama (sebelum aplikasi disederhanakan),
 * disimpan supaya bisa dibaca, tidak memengaruhi uang, dan tidak bisa dibuat lagi.
 */
export const JENIS = {
  masuk: { label: "Uang masuk", ikon: "💰", ket: "Hasil jualan, dana TikTok masuk saldo, tambah modal" },
  keluar: { label: "Uang keluar", ikon: "💸", ket: "Belanja bahan, kemasan, ongkir, iklan, prive" },
  pindah: { label: "Pindah uang", ikon: "🔁", ket: "Tarik saldo TikTok ke rekening, ambil tunai di ATM" },
  penyesuaian: { label: "Penyesuaian saldo", ikon: "⚖️", ket: "Dari Samakan saldo" },
  arsip_pesanan: { label: "Arsip: pesanan", ikon: "🗂️", ket: "Catatan lama" },
  arsip_resi: { label: "Arsip: resi", ikon: "🗂️", ket: "Catatan lama" },
  arsip_catatan: { label: "Arsip: catatan", ikon: "🗂️", ket: "Catatan lama" },
} as const;

export type JenisEntri = keyof typeof JENIS;
export type JenisPilihan = "masuk" | "keluar" | "pindah";

/** Jenis yang bisa dipilih di layar Catat. */
export const JENIS_PILIHAN: JenisPilihan[] = ["masuk", "keluar", "pindah"];

export function adalahJenis(x: string): x is JenisEntri {
  return Object.prototype.hasOwnProperty.call(JENIS, x);
}

export function adalahJenisPilihan(x: string): x is JenisPilihan {
  return (JENIS_PILIHAN as string[]).includes(x);
}

export function adalahArsip(jenis: string): boolean {
  return jenis.startsWith("arsip_");
}

export const DOMPET_BAWAAN = [
  { jenis: "tunai", nama: "Tunai", urutan: 1 },
  { jenis: "rekening", nama: "Rekening / E-wallet", urutan: 2 },
  { jenis: "tiktok", nama: "Saldo TikTok", urutan: 3 },
] as const;

export type Arah = "masuk" | "keluar";
/** usaha: dihitung ke laba. modal: uang pribadi ditambahkan ke usaha. prive: uang usaha diambil untuk pribadi. */
export type Sifat = "usaha" | "modal" | "prive";

/**
 * Kategori bawaan tiap akun. Namanya sengaja umum (tidak menyebut produk tertentu).
 * Pengguna bisa mengganti nama, menyembunyikan, atau menambah kategori usaha sendiri.
 * Tambah modal dan Prive dikunci karena memengaruhi hitungan laba.
 */
export const KATEGORI_BAWAAN: { arah: Arah; nama: string; sifat: Sifat; kode: string; urutan: number }[] = [
  { arah: "masuk", nama: "Hasil jualan", sifat: "usaha", kode: "jualan", urutan: 1 },
  { arah: "masuk", nama: "Tambah modal", sifat: "modal", kode: "modal", urutan: 2 },
  { arah: "keluar", nama: "Bahan baku", sifat: "usaha", kode: "bahan_baku", urutan: 1 },
  { arah: "keluar", nama: "Produksi", sifat: "usaha", kode: "produksi", urutan: 2 },
  { arah: "keluar", nama: "Kemasan", sifat: "usaha", kode: "kemasan", urutan: 3 },
  { arah: "keluar", nama: "Ongkir", sifat: "usaha", kode: "ongkir", urutan: 4 },
  { arah: "keluar", nama: "Iklan & promosi", sifat: "usaha", kode: "iklan", urutan: 5 },
  { arah: "keluar", nama: "Lainnya", sifat: "usaha", kode: "lainnya", urutan: 6 },
  { arah: "keluar", nama: "Prive (ambil untuk pribadi)", sifat: "prive", kode: "prive", urutan: 7 },
];

/** Kategori yang tidak bisa diubah, disembunyikan, atau dihapus. */
export function kategoriTerkunci(k: { sifat: string }): boolean {
  return k.sifat !== "usaha";
}

/** Penjelasan singkat sifat kategori, untuk teks bantuan. */
export const KET_SIFAT: Record<Sifat, string> = {
  usaha: "Dihitung ke laba usaha",
  modal: "Uang pribadi yang dimasukkan ke usaha. Tidak dihitung laba.",
  prive: "Uang usaha yang dipakai untuk kebutuhan pribadi. Tidak mengurangi laba.",
};
