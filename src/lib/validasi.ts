import { adalahJenis, type JenisEntri } from "./jenis";
import { bacaRupiah } from "./uang";
import { sahTanggal } from "./tanggal";

export type EntriInput = {
  tanggal: string;
  jenis: JenisEntri;
  jumlah: number;
  biaya: number;
  bungkus: number | null;
  dompetId: number | null;
  dompetTujuanId: number | null;
  pesananId: number | null;
  resi: string | null;
  kurir: string | null;
  keterangan: string;
};

type Sumber = { get(nama: string): FormDataEntryValue | null } | Record<string, string | undefined>;

function ambil(f: Sumber, nama: string): string {
  const v = typeof (f as FormData).get === "function" ? (f as FormData).get(nama) : (f as Record<string, string | undefined>)[nama];
  return typeof v === "string" ? v.trim() : "";
}

function angkaId(s: string): number | null {
  return /^\d+$/.test(s) ? Number(s) : null;
}

/** Baca isian form Catat. Pesan galat ditulis untuk pengguna awam. */
export function bacaFormEntri(f: Sumber): { data: EntriInput } | { galat: string } {
  const jenis = ambil(f, "jenis");
  if (!adalahJenis(jenis) || jenis === "penyesuaian") return { galat: "Jenis catatan tidak dikenal." };
  const tanggal = ambil(f, "tanggal");
  if (!sahTanggal(tanggal)) return { galat: "Tanggalnya belum benar." };
  const keterangan = ambil(f, "keterangan").slice(0, 300);
  const jumlah = bacaRupiah(ambil(f, "jumlah")) ?? 0;
  const data: EntriInput = {
    tanggal, jenis, jumlah, biaya: 0, bungkus: null, dompetId: null, dompetTujuanId: null,
    pesananId: null, resi: null, kurir: null, keterangan,
  };
  const butuhJumlah = ["penjualan", "dana_tiktok", "tarik_dana", "pengeluaran", "belanja_bahan"].includes(jenis);
  if (butuhJumlah && jumlah <= 0) return { galat: "Isi jumlah uangnya dulu, ya." };
  if (jumlah > 2_000_000_000) return { galat: "Jumlahnya terlalu besar." };

  switch (jenis) {
    case "penjualan": {
      const b = bacaRupiah(ambil(f, "bungkus"));
      data.bungkus = b && b > 0 ? Math.min(b, 100_000) : null;
      data.dompetId = angkaId(ambil(f, "dompetId")); // kosong = dibayar lewat TikTok
      break;
    }
    case "kirim": {
      const resi = ambil(f, "resi").replace(/\s+/g, "").slice(0, 60);
      if (!resi) return { galat: "Isi nomor resinya dulu, ya." };
      data.resi = resi;
      data.kurir = ambil(f, "kurir").slice(0, 40) || null;
      data.pesananId = angkaId(ambil(f, "pesananId"));
      data.jumlah = 0;
      break;
    }
    case "tarik_dana": {
      data.biaya = bacaRupiah(ambil(f, "biaya")) ?? 0;
      if (data.biaya > jumlah) return { galat: "Biaya tarik tidak boleh lebih besar dari dana yang ditarik." };
      data.dompetTujuanId = angkaId(ambil(f, "dompetTujuanId"));
      if (!data.dompetTujuanId) return { galat: "Pilih uangnya masuk ke mana." };
      break;
    }
    case "pengeluaran":
    case "belanja_bahan": {
      data.dompetId = angkaId(ambil(f, "dompetId"));
      if (!data.dompetId) return { galat: "Pilih uangnya diambil dari mana." };
      break;
    }
    case "catatan":
      data.jumlah = 0;
      if (!keterangan) return { galat: "Tulis catatannya dulu, ya." };
      break;
  }
  return { data };
}
