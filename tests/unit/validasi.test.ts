import { describe, expect, it } from "vitest";
import { bacaFormEntri } from "@/lib/validasi";

const tgl = "2026-12-17";

describe("baca isian form", () => {
  it("membaca rupiah dengan titik ribuan", () => {
    const r = bacaFormEntri({ jenis: "penjualan", tanggal: tgl, jumlah: "Rp 45.000", bungkus: "3", dompetId: "" });
    expect("data" in r && r.data).toMatchObject({ jumlah: 45000, bungkus: 3, dompetId: null });
  });
  it("menolak jumlah kosong", () => {
    expect(bacaFormEntri({ jenis: "pengeluaran", tanggal: tgl, jumlah: "", dompetId: "1" })).toEqual({ galat: "Isi jumlah uangnya dulu, ya." });
  });
  it("kirim resi wajib nomor resi dan membuang spasi", () => {
    expect(bacaFormEntri({ jenis: "kirim", tanggal: tgl, resi: "" })).toHaveProperty("galat");
    const r = bacaFormEntri({ jenis: "kirim", tanggal: tgl, resi: " JP 1234 5678 ", kurir: "J&T", pesananId: "9" });
    expect("data" in r && r.data).toMatchObject({ resi: "JP12345678", kurir: "J&T", pesananId: 9, jumlah: 0 });
  });
  it("biaya tarik tidak boleh melebihi dana", () => {
    expect(bacaFormEntri({ jenis: "tarik_dana", tanggal: tgl, jumlah: "1000", biaya: "2000", dompetTujuanId: "2" })).toHaveProperty("galat");
  });
  it("menolak tanggal yang tidak ada dan jenis penyesuaian dari form", () => {
    expect(bacaFormEntri({ jenis: "catatan", tanggal: "2026-02-30", keterangan: "x" })).toHaveProperty("galat");
    expect(bacaFormEntri({ jenis: "penyesuaian", tanggal: tgl, jumlah: "1000" })).toHaveProperty("galat");
  });
});
