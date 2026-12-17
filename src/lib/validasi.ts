import { adalahJenisPilihan, type JenisPilihan } from "./jenis";
import { bacaRupiah } from "./uang";
import { sahTanggal } from "./tanggal";

export type EntriInput = {
  tanggal: string;
  jenis: JenisPilihan;
  jumlah: number;
  biaya: number;
  bungkus: number | null;
  dompetId: number | null;
  dompetTujuanId: number | null;
  kategoriId: number | null;
  keterangan: string;
  /** Kunci sekali-pakai dari form, supaya simpan dobel tidak tercatat dua kali. */
  kunci: string | null;
};

type Sumber = { get(nama: string): FormDataEntryValue | null } | Record<string, string | undefined>;

function ambil(f: Sumber, nama: string): string {
  const v = typeof (f as FormData).get === "function" ? (f as FormData).get(nama) : (f as Record<string, string | undefined>)[nama];
  return typeof v === "string" ? v.trim() : "";
}

function angkaId(s: string): number | null {
  return /^\d{1,9}$/.test(s) ? Number(s) : null;
}

export function bacaKunci(s: string): string | null {
  return /^[A-Za-z0-9-]{8,64}$/.test(s) ? s : null;
}

/** Baca isian form Catat. Pesan galat ditulis untuk pengguna awam. */
export function bacaFormEntri(f: Sumber): { data: EntriInput } | { galat: string } {
  const jenis = ambil(f, "jenis");
  if (!adalahJenisPilihan(jenis)) return { galat: "Jenis catatan tidak dikenal." };
  const tanggal = ambil(f, "tanggal");
  if (!sahTanggal(tanggal)) return { galat: "Tanggalnya belum benar." };
  const jumlah = bacaRupiah(ambil(f, "jumlah")) ?? 0;
  if (jumlah <= 0) return { galat: "Isi jumlah uangnya dulu, ya." };
  if (jumlah > 2_000_000_000) return { galat: "Jumlahnya terlalu besar." };

  const data: EntriInput = {
    tanggal, jenis, jumlah, biaya: 0, bungkus: null,
    dompetId: angkaId(ambil(f, "dompetId")), dompetTujuanId: null, kategoriId: null,
    keterangan: ambil(f, "keterangan").slice(0, 300),
    kunci: bacaKunci(ambil(f, "kunci")),
  };

  switch (jenis) {
    case "masuk": {
      if (!data.dompetId) return { galat: "Pilih uangnya masuk ke mana." };
      data.kategoriId = angkaId(ambil(f, "kategoriId"));
      if (!data.kategoriId) return { galat: "Pilih uang masuknya dari apa." };
      const b = bacaRupiah(ambil(f, "bungkus"));
      data.bungkus = b && b > 0 ? Math.min(b, 100_000) : null;
      break;
    }
    case "keluar": {
      if (!data.dompetId) return { galat: "Pilih uangnya diambil dari mana." };
      data.kategoriId = angkaId(ambil(f, "kategoriId"));
      if (!data.kategoriId) return { galat: "Pilih uangnya untuk apa." };
      break;
    }
    case "pindah": {
      if (!data.dompetId) return { galat: "Pilih uangnya dipindah dari mana." };
      data.dompetTujuanId = angkaId(ambil(f, "dompetTujuanId"));
      if (!data.dompetTujuanId) return { galat: "Pilih uangnya dipindah ke mana." };
      if (data.dompetTujuanId === data.dompetId) return { galat: "Dompet asal dan tujuan tidak boleh sama." };
      data.biaya = bacaRupiah(ambil(f, "biaya")) ?? 0;
      if (data.biaya >= jumlah) return { galat: "Biaya harus lebih kecil dari jumlah yang dipindah." };
      break;
    }
  }
  return { data };
}

/** Baca nama kategori baru atau yang diganti. */
export function bacaNamaKategori(s: string): { nama: string } | { galat: string } {
  const nama = s.replace(/\s+/g, " ").trim();
  if (!nama) return { galat: "Tulis nama kategorinya dulu, ya." };
  if (nama.length > 40) return { galat: "Nama kategori maksimal 40 huruf." };
  return { nama };
}
