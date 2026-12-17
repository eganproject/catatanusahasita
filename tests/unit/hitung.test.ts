import { describe, expect, it } from "vitest";
import { gerakDompet, hitungSaldo, ringkas, type EntriUang } from "@/lib/hitung";

const TUNAI = 1, REK = 2, TT = 3;
let n = 0;
const e = (x: Partial<EntriUang> & { jenis: string }): EntriUang => ({ id: ++n, jumlah: 0, biaya: 0, dompetId: null, dompetTujuanId: null, ...x });

describe("aturan uang", () => {
  it("pesanan lewat TikTok tidak mengubah saldo, pesanan dibayar langsung menambah saldo", () => {
    expect(gerakDompet(e({ jenis: "penjualan", jumlah: 30000 }))).toEqual([]);
    expect(gerakDompet(e({ jenis: "penjualan", jumlah: 30000, dompetId: TUNAI }))).toEqual([{ dompetId: TUNAI, ubah: 30000 }]);
  });

  it("tarik dana memindah saldo dan biaya tarik jadi pengeluaran", () => {
    const t = e({ jenis: "tarik_dana", jumlah: 100000, biaya: 2500, dompetId: TT, dompetTujuanId: REK });
    expect(gerakDompet(t)).toEqual([{ dompetId: TT, ubah: -100000 }, { dompetId: REK, ubah: 97500 }]);
    const r = ringkas([t]);
    expect(r.uangMasuk).toBe(0);
    expect(r.uangKeluar).toBe(2500);
    expect(r.pindahSaldo).toBe(100000);
  });

  it("omzet pesanan TikTok tidak dihitung dua kali dengan dana TikTok masuk", () => {
    const r = ringkas([
      e({ jenis: "penjualan", jumlah: 50000, bungkus: 2 }),
      e({ jenis: "penjualan", jumlah: 25000, bungkus: 1, dompetId: TUNAI }),
      e({ jenis: "dana_tiktok", jumlah: 45000, dompetId: TT }),
    ]);
    expect(r.omzetPesanan).toBe(75000);
    expect(r.omzetLewatTiktok).toBe(50000);
    expect(r.uangMasuk).toBe(25000 + 45000);
    expect(r.jumlahPesanan).toBe(2);
    expect(r.jumlahBungkus).toBe(3);
  });

  it("penyesuaian mengubah saldo tapi tidak masuk laba", () => {
    const daftar = [e({ jenis: "penyesuaian", jumlah: -5000, dompetId: TUNAI }), e({ jenis: "pengeluaran", jumlah: 1000, dompetId: TUNAI })];
    expect(hitungSaldo(daftar).get(TUNAI)).toBe(-6000);
    const r = ringkas(daftar);
    expect(r.labaKasar).toBe(-1000);
    expect(r.penyesuaian).toBe(-5000);
  });

  it("selalu cocok: perubahan total saldo = laba kasar + penyesuaian", () => {
    const acak = (m: number) => Math.floor(Math.random() * m);
    const jenis = ["penjualan", "dana_tiktok", "tarik_dana", "pengeluaran", "belanja_bahan", "penyesuaian", "kirim", "catatan"];
    for (let ulang = 0; ulang < 50; ulang++) {
      const daftar = Array.from({ length: 40 }, () => {
        const j = jenis[acak(jenis.length)];
        const jumlah = acak(200000) + 1;
        if (j === "tarik_dana") return e({ jenis: j, jumlah, biaya: acak(jumlah), dompetId: TT, dompetTujuanId: [TUNAI, REK][acak(2)] });
        if (j === "penjualan") return e({ jenis: j, jumlah, dompetId: [null, TUNAI, REK][acak(3)] });
        if (j === "penyesuaian") return e({ jenis: j, jumlah: jumlah - 100000, dompetId: [TUNAI, REK, TT][acak(3)] });
        return e({ jenis: j, jumlah, dompetId: [TUNAI, REK, TT][acak(3)] });
      });
      const total = [...hitungSaldo(daftar).values()].reduce((a, b) => a + b, 0);
      const r = ringkas(daftar);
      expect(total).toBe(r.labaKasar + r.penyesuaian);
    }
  });
});
