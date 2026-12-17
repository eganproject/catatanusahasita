import { describe, expect, it } from "vitest";
import { bacaFormEntri, bacaNamaKategori } from "@/lib/validasi";

const tgl = "2026-12-17";

describe("baca isian form", () => {
  it("membaca uang masuk dengan titik ribuan, pcs, dan kunci", () => {
    const r = bacaFormEntri({ jenis: "masuk", tanggal: tgl, jumlah: "Rp 45.000", bungkus: "3", dompetId: "3", kategoriId: "7", kunci: "0b0f6c4e-1111-4222-8333-944455556666" });
    expect("data" in r && r.data).toMatchObject({ jumlah: 45000, bungkus: 3, dompetId: 3, kategoriId: 7, kunci: "0b0f6c4e-1111-4222-8333-944455556666" });
  });
  it("kunci yang aneh diabaikan", () => {
    const r = bacaFormEntri({ jenis: "keluar", tanggal: tgl, jumlah: "1000", dompetId: "1", kategoriId: "2", kunci: "x'; drop" });
    expect("data" in r && r.data.kunci).toBeNull();
  });
  it("menolak jumlah kosong, dompet kosong, dan kategori kosong", () => {
    expect(bacaFormEntri({ jenis: "keluar", tanggal: tgl, jumlah: "", dompetId: "1", kategoriId: "2" })).toEqual({ galat: "Isi jumlah uangnya dulu, ya." });
    expect(bacaFormEntri({ jenis: "keluar", tanggal: tgl, jumlah: "1000", kategoriId: "2" })).toHaveProperty("galat");
    expect(bacaFormEntri({ jenis: "masuk", tanggal: tgl, jumlah: "1000", dompetId: "1" })).toHaveProperty("galat");
  });
  it("pindah uang: tujuan wajib, tidak boleh sama, biaya lebih kecil dari jumlah", () => {
    expect(bacaFormEntri({ jenis: "pindah", tanggal: tgl, jumlah: "1000", dompetId: "3" })).toHaveProperty("galat");
    expect(bacaFormEntri({ jenis: "pindah", tanggal: tgl, jumlah: "1000", dompetId: "3", dompetTujuanId: "3" })).toHaveProperty("galat");
    expect(bacaFormEntri({ jenis: "pindah", tanggal: tgl, jumlah: "1000", biaya: "1000", dompetId: "3", dompetTujuanId: "2" })).toHaveProperty("galat");
    const r = bacaFormEntri({ jenis: "pindah", tanggal: tgl, jumlah: "1000", biaya: "100", dompetId: "3", dompetTujuanId: "2", kategoriId: "9" });
    expect("data" in r && r.data).toMatchObject({ biaya: 100, dompetTujuanId: 2, kategoriId: null });
  });
  it("menolak tanggal yang tidak ada, jenis lama, dan penyesuaian dari form", () => {
    expect(bacaFormEntri({ jenis: "keluar", tanggal: "2026-02-30", jumlah: "1000", dompetId: "1", kategoriId: "2" })).toHaveProperty("galat");
    for (const jenis of ["penyesuaian", "penjualan", "kirim", "catatan", "arsip_resi"]) {
      expect(bacaFormEntri({ jenis, tanggal: tgl, jumlah: "1000", dompetId: "1" })).toHaveProperty("galat");
    }
  });
  it("nama kategori dirapikan dan dibatasi", () => {
    expect(bacaNamaKategori("  Sewa   tempat ")).toEqual({ nama: "Sewa tempat" });
    expect(bacaNamaKategori("")).toHaveProperty("galat");
    expect(bacaNamaKategori("x".repeat(41))).toHaveProperty("galat");
  });
});
