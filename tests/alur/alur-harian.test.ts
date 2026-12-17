/**
 * Tes ujung-ke-ujung alur harian dengan database PostgreSQL sungguhan:
 * pesanan masuk → kirim resi → dana TikTok masuk → tarik dana → pengeluaran → laporan → cocokkan saldo.
 * Isian dibaca lewat bacaFormEntri dan disimpan lewat simpanEntri, jalur yang sama dengan tombol Simpan di aplikasi.
 *
 * Jalankan: DATABASE_URL_TES=postgres://.../catatan_usaha_tes npm run test:alur
 * PERINGATAN: semua tabel di database tes dikosongkan.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buatDb, type Db } from "@/lib/db";
import { buatAkun, cekMasuk } from "@/lib/akun";
import { bacaFormEntri } from "@/lib/validasi";
import * as L from "@/lib/layanan";
import { csvLaporan } from "@/lib/laporan-csv";
// @ts-expect-error skrip .mjs tanpa tipe
import { migrasi } from "../../scripts/migrate.mjs";

const URL_TES = process.env.DATABASE_URL_TES;
const H1 = "2026-12-14", H2 = "2026-12-15", H3 = "2026-12-16";

describe.skipIf(!URL_TES)("alur harian penjual basreng", () => {
  let db: Db;
  let tutup: () => Promise<void>;
  let uid: number;
  let dompet: Record<string, number>;

  const catat = async (isian: Record<string, string>) => {
    const baca = bacaFormEntri(isian);
    if ("galat" in baca) throw new Error(baca.galat);
    const r = await L.simpanEntri(db, uid, baca.data);
    if ("galat" in r) throw new Error(r.galat);
    return r.id;
  };
  const saldo = async () => {
    const s = await L.saldoDompet(db, uid);
    return { tunai: s.daftar.find((d) => d.jenis === "tunai")!.saldo, rekening: s.daftar.find((d) => d.jenis === "rekening")!.saldo, tiktok: s.daftar.find((d) => d.jenis === "tiktok")!.saldo, total: s.total };
  };

  beforeAll(async () => {
    const x = buatDb(URL_TES!);
    db = x.db;
    tutup = () => x.pool.end();
    await x.pool.query("DROP TABLE IF EXISTS entri, dompet, pengguna, _migrasi CASCADE");
    await migrasi(URL_TES!, () => {});
    uid = await buatAkun(db, "bu.ani@contoh.test", "Basreng Bu Ani", "sandi-rahasia-123");
    dompet = Object.fromEntries((await L.daftarDompet(db, uid)).map((d) => [d.jenis, d.id]));
  });
  afterAll(async () => tutup?.());

  it("akun baru punya tiga dompet dan bisa masuk", async () => {
    expect(Object.keys(dompet).sort()).toEqual(["rekening", "tiktok", "tunai"]);
    expect(await cekMasuk(db, "BU.ANI@contoh.test", "sandi-rahasia-123")).toMatchObject({ id: uid });
    expect(await cekMasuk(db, "bu.ani@contoh.test", "salah")).toBeNull();
  });

  it("menjalankan satu putaran alur dan saldo serta laporan selalu cocok", async () => {
    // Hari 1: isi saldo awal lewat Cocokkan saldo, belanja bahan, dua pesanan TikTok, satu beli langsung
    await L.cocokkanSaldo(db, uid, { [dompet.tunai]: 200000 }, H1);
    await catat({ jenis: "belanja_bahan", tanggal: H1, jumlah: "60.000", dompetId: String(dompet.tunai), keterangan: "Singkong & bumbu" });
    const p1 = await catat({ jenis: "penjualan", tanggal: H1, jumlah: "30.000", bungkus: "2", dompetId: "", keterangan: "Rina, pedas" });
    const p2 = await catat({ jenis: "penjualan", tanggal: H1, jumlah: "45.000", bungkus: "3", dompetId: "", keterangan: "Dodi, original" });
    await catat({ jenis: "penjualan", tanggal: H1, jumlah: "15.000", bungkus: "1", dompetId: String(dompet.tunai), keterangan: "Tetangga" });
    expect((await L.pesananBelumKirim(db, uid)).map((p) => p.id).sort()).toEqual([p1, p2, expect.any(Number)].sort());

    // Kirim resi untuk dua pesanan TikTok → keduanya hilang dari "belum dikirim"
    await catat({ jenis: "kirim", tanggal: H1, pesananId: String(p1), kurir: "J&T", resi: "JP0001" });
    await catat({ jenis: "kirim", tanggal: H1, pesananId: String(p2), kurir: "SPX", resi: "SPXID0002" });
    const belum = await L.pesananBelumKirim(db, uid);
    expect(belum.map((p) => p.id)).not.toContain(p1);
    expect(belum.map((p) => p.id)).not.toContain(p2);

    // Jurnal menyambungkan pesanan ↔ resi
    const jurnal = await L.jurnalBulan(db, uid, "2026-12");
    expect(jurnal.find((e) => e.id === p1)?.pengiriman).toMatchObject({ resi: "JP0001", kurir: "J&T" });
    expect(jurnal.find((e) => e.resi === "SPXID0002")?.pesanan).toMatchObject({ id: p2 });

    expect(await saldo()).toEqual({ tunai: 200000 - 60000 + 15000, rekening: 0, tiktok: 0, total: 155000 });

    // Hari 2: dana TikTok cair (sudah dipotong admin), lalu ditarik ke rekening dengan biaya
    await catat({ jenis: "dana_tiktok", tanggal: H2, jumlah: "68.000" });
    expect((await saldo()).tiktok).toBe(68000);
    await catat({ jenis: "tarik_dana", tanggal: H2, jumlah: "68.000", biaya: "2.500", dompetTujuanId: String(dompet.rekening) });
    expect(await saldo()).toEqual({ tunai: 155000, rekening: 65500, tiktok: 0, total: 220500 });

    // Hari 3: pengeluaran plastik dari rekening
    await catat({ jenis: "pengeluaran", tanggal: H3, jumlah: "10.000", dompetId: String(dompet.rekening), keterangan: "Plastik klip" });
    await catat({ jenis: "catatan", tanggal: H3, keterangan: "Coba rasa jeruk purut minggu depan" });

    // Laporan tiga hari
    const lap = await L.laporan(db, uid, H1, H3);
    const r = lap.ringkasan;
    expect(r.uangMasuk).toBe(15000 + 68000);
    expect(r.uangKeluar).toBe(60000 + 2500 + 10000);
    expect(r.labaKasar).toBe(83000 - 72500);
    expect(r.omzetPesanan).toBe(90000);
    expect(r.omzetLewatTiktok).toBe(75000);
    expect(r.jumlahPesanan).toBe(3);
    expect(r.jumlahBungkus).toBe(6);
    expect(r.pindahSaldo).toBe(68000);
    expect(r.penyesuaian).toBe(200000);
    expect(lap.resi.map((e) => e.resi).sort()).toEqual(["JP0001", "SPXID0002"]);

    // Saldo total selalu = laba kasar + penyesuaian (tidak ada uang yang "hilang" di alur)
    const s = await saldo();
    expect(s.total).toBe(r.labaKasar + r.penyesuaian);

    // Laporan per hari dijumlah = laporan tiga hari
    const perHari = await Promise.all([H1, H2, H3].map((h) => L.laporan(db, uid, h, h)));
    expect(perHari.reduce((a, x) => a + x.ringkasan.labaKasar, 0)).toBe(r.labaKasar);

    // File unduhan memuat ringkasan dan semua catatan
    const csv = csvLaporan({ dari: H1, sampai: H3, ...lap }, new Map(Object.entries(dompet).map(([k, v]) => [v, k])));
    expect(csv).toContain("Laba kasar;10500");
    expect(csv).toContain("SPXID0002");
    expect(csv.trim().split("\r\n")).toHaveLength(15 + lap.daftar.length);

    // Cocokkan saldo: uang tunai ternyata kurang 5.000 → dicatat penyesuaian, laba tidak berubah
    const hasil = await L.cocokkanSaldo(db, uid, { [dompet.tunai]: 150000, [dompet.rekening]: 55500 }, H3);
    expect(hasil).toEqual([{ dompet: "Tunai", selisih: -5000 }]);
    expect((await saldo()).tunai).toBe(150000);
    expect((await L.laporan(db, uid, H1, H3)).ringkasan.labaKasar).toBe(r.labaKasar);
  });

  it("mengubah dan menghapus catatan langsung tercermin di saldo", async () => {
    const id = await catat({ jenis: "pengeluaran", tanggal: H3, jumlah: "1.000", dompetId: String(dompet.tunai) });
    const sebelum = (await saldo()).tunai;
    const baca = bacaFormEntri({ jenis: "pengeluaran", tanggal: H3, jumlah: "3.000", dompetId: String(dompet.tunai) });
    if ("galat" in baca) throw new Error(baca.galat);
    await L.simpanEntri(db, uid, baca.data, id);
    expect((await saldo()).tunai).toBe(sebelum - 2000);
    expect(await L.hapusEntri(db, uid, id)).toBe(true);
    expect((await saldo()).tunai).toBe(sebelum + 1000);
  });

  it("menghapus pesanan membuat resinya jadi tanpa pesanan", async () => {
    const p = await catat({ jenis: "penjualan", tanggal: H3, jumlah: "20.000", dompetId: "" });
    const k = await catat({ jenis: "kirim", tanggal: H3, pesananId: String(p), resi: "JNE9" });
    await L.hapusEntri(db, uid, p);
    expect((await L.ambilEntri(db, uid, k))?.pesananId).toBeNull();
  });

  it("data pengguna lain tidak bisa disentuh", async () => {
    const lain = await buatAkun(db, "orang.lain@contoh.test", "Lain", "sandi-lain-123");
    const dompetLain = (await L.daftarDompet(db, lain))[0].id;
    const milikku = (await L.jurnalBulan(db, uid, "2026-12"))[0];
    // Pakai dompet orang lain → ditolak
    const baca = bacaFormEntri({ jenis: "pengeluaran", tanggal: H3, jumlah: "1000", dompetId: String(dompetLain) });
    if ("galat" in baca) throw new Error(baca.galat);
    expect(await L.simpanEntri(db, uid, baca.data)).toHaveProperty("galat");
    // Hapus / lihat catatan orang lain → tidak bisa
    expect(await L.hapusEntri(db, lain, milikku.id)).toBe(false);
    expect(await L.ambilEntri(db, lain, milikku.id)).toBeNull();
    // Kirim resi ke pesanan orang lain → ditolak
    const pesananKu = (await L.jurnalBulan(db, uid, "2026-12")).find((e) => e.jenis === "penjualan")!;
    const k = bacaFormEntri({ jenis: "kirim", tanggal: H3, pesananId: String(pesananKu.id), resi: "X1" });
    if ("galat" in k) throw new Error(k.galat);
    expect(await L.simpanEntri(db, lain, k.data)).toHaveProperty("galat");
  });

  it("pesanan tidak bisa dibayar ke Saldo TikTok dan jenis catatan tidak bisa diganti", async () => {
    const baca = bacaFormEntri({ jenis: "penjualan", tanggal: H3, jumlah: "1000", dompetId: String(dompet.tiktok) });
    if ("galat" in baca) throw new Error(baca.galat);
    expect(await L.simpanEntri(db, uid, baca.data)).toHaveProperty("galat");
    const id = await catat({ jenis: "catatan", tanggal: H3, keterangan: "x" });
    const ubah = bacaFormEntri({ jenis: "pengeluaran", tanggal: H3, jumlah: "1000", dompetId: String(dompet.tunai) });
    if ("galat" in ubah) throw new Error(ubah.galat);
    expect(await L.simpanEntri(db, uid, ubah.data, id)).toHaveProperty("galat");
  });
});
