import { describe, expect, it } from "vitest";
import { gerakDompet, hitungSaldo, ringkas, type EntriUang } from "@/lib/hitung";

const TUNAI = 1, REK = 2, TT = 3;
const JUALAN = 10, MODAL = 11, BAHAN = 20, PRIVE = 21;
const SIFAT: Record<number, string> = { [JUALAN]: "usaha", [MODAL]: "modal", [BAHAN]: "usaha", [PRIVE]: "prive" };
let n = 0;
const e = (x: Partial<EntriUang> & { jenis: string }): EntriUang => ({
  id: ++n, jumlah: 0, biaya: 0, dompetId: null, dompetTujuanId: null, ...x,
  sifat: x.kategoriId ? SIFAT[x.kategoriId] : null,
});

describe("aturan uang", () => {
  it("uang masuk menambah saldo, uang keluar mengurangi saldo", () => {
    expect(gerakDompet(e({ jenis: "masuk", jumlah: 30000, dompetId: TT, kategoriId: JUALAN }))).toEqual([{ dompetId: TT, ubah: 30000 }]);
    expect(gerakDompet(e({ jenis: "keluar", jumlah: 5000, dompetId: TUNAI, kategoriId: BAHAN }))).toEqual([{ dompetId: TUNAI, ubah: -5000 }]);
  });

  it("pindah uang memindah saldo dan biayanya jadi uang keluar", () => {
    const t = e({ jenis: "pindah", jumlah: 100000, biaya: 2500, dompetId: TT, dompetTujuanId: REK });
    expect(gerakDompet(t)).toEqual([{ dompetId: TT, ubah: -100000 }, { dompetId: REK, ubah: 97500 }]);
    const r = ringkas([t]);
    expect(r.uangMasuk).toBe(0);
    expect(r.uangKeluar).toBe(2500);
    expect(r.pindahUang).toBe(100000);
    expect(r.labaKasar).toBe(-2500);
  });

  it("tambah modal dan prive mengubah saldo tapi tidak mengubah laba", () => {
    const daftar = [
      e({ jenis: "masuk", jumlah: 500000, dompetId: REK, kategoriId: MODAL }),
      e({ jenis: "masuk", jumlah: 80000, dompetId: TT, kategoriId: JUALAN, bungkus: 4 }),
      e({ jenis: "keluar", jumlah: 30000, dompetId: TUNAI, kategoriId: BAHAN }),
      e({ jenis: "keluar", jumlah: 50000, dompetId: TUNAI, kategoriId: PRIVE }),
    ];
    const r = ringkas(daftar);
    expect(r).toMatchObject({ uangMasuk: 80000, uangKeluar: 30000, labaKasar: 50000, modal: 500000, prive: 50000, barangTerjual: 4 });
    expect(r.perKategori[PRIVE]).toEqual({ banyak: 1, total: 50000 });
    expect(hitungSaldo(daftar).get(TUNAI)).toBe(-80000);
  });

  it("penyesuaian mengubah saldo tapi tidak masuk laba, arsip tidak memengaruhi apa pun", () => {
    const daftar = [
      e({ jenis: "penyesuaian", jumlah: -5000, dompetId: TUNAI }),
      e({ jenis: "keluar", jumlah: 1000, dompetId: TUNAI, kategoriId: BAHAN }),
      e({ jenis: "arsip_pesanan", jumlah: 99000 }),
      e({ jenis: "arsip_resi" }),
    ];
    expect(hitungSaldo(daftar).get(TUNAI)).toBe(-6000);
    const r = ringkas(daftar);
    expect(r.labaKasar).toBe(-1000);
    expect(r.penyesuaian).toBe(-5000);
  });

  it("selalu cocok: perubahan total saldo = laba + modal − prive + penyesuaian", () => {
    const acak = (m: number) => Math.floor(Math.random() * m);
    const dompet = [TUNAI, REK, TT];
    for (let ulang = 0; ulang < 50; ulang++) {
      const daftar = Array.from({ length: 40 }, () => {
        const jumlah = acak(200000) + 1;
        switch (acak(5)) {
          case 0: return e({ jenis: "masuk", jumlah, dompetId: dompet[acak(3)], kategoriId: [JUALAN, MODAL][acak(2)], bungkus: acak(5) });
          case 1: return e({ jenis: "keluar", jumlah, dompetId: dompet[acak(3)], kategoriId: [BAHAN, PRIVE][acak(2)] });
          case 2: {
            const a = acak(3);
            return e({ jenis: "pindah", jumlah, biaya: acak(jumlah), dompetId: dompet[a], dompetTujuanId: dompet[(a + 1 + acak(2)) % 3] });
          }
          case 3: return e({ jenis: "penyesuaian", jumlah: jumlah - 100000, dompetId: dompet[acak(3)] });
          default: return e({ jenis: "arsip_catatan" });
        }
      });
      const total = [...hitungSaldo(daftar).values()].reduce((a, b) => a + b, 0);
      const r = ringkas(daftar);
      expect(total).toBe(r.labaKasar + r.modal - r.prive + r.penyesuaian);
    }
  });
});
