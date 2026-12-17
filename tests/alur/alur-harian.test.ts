/**
 * Tes ujung-ke-ujung dengan database PostgreSQL sungguhan:
 * 1. Data versi lama (8 jenis catatan) dipindah ke tiga jenis baru tanpa mengubah saldo dan laba.
 * 2. Alur harian: saldo awal → uang keluar → uang masuk → pindah uang → prive → laporan → samakan saldo.
 * Isian dibaca lewat bacaFormEntri dan disimpan lewat simpanEntri, jalur yang sama dengan tombol Simpan di aplikasi.
 *
 * Jalankan: DATABASE_URL_TES=postgres://.../catatan_usaha_tes npm run test:alur
 * PERINGATAN: semua tabel di database tes dikosongkan.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { buatDb, type Db } from "@/lib/db";
import { buatAkun, cekMasuk } from "@/lib/akun";
import { bacaFormEntri } from "@/lib/validasi";
import * as L from "@/lib/layanan";
import { csvLaporan } from "@/lib/laporan-csv";
// @ts-expect-error skrip .mjs tanpa tipe
import { migrasi } from "../../scripts/migrate.mjs";

const URL_TES = process.env.DATABASE_URL_TES;
const H1 = "2026-12-14", H2 = "2026-12-15", H3 = "2026-12-16";
const FOLDER = path.join(__dirname, "..", "..", "db", "migrasi");

describe.skipIf(!URL_TES)("catatan keuangan usaha", () => {
  let db: Db;
  let pool: Pool;
  let uid: number;
  let dompet: Record<string, number>;
  let kat: Record<string, number>;

  const catat = async (isian: Record<string, string>, u = uid) => {
    const baca = bacaFormEntri(isian);
    if ("galat" in baca) throw new Error(baca.galat);
    const r = await L.simpanEntri(db, u, baca.data);
    if ("galat" in r) throw new Error(r.galat);
    return r.id;
  };
  const saldo = async (u = uid) => {
    const s = await L.saldoDompet(db, u);
    const ambil = (j: string) => s.daftar.find((d) => d.jenis === j)!.saldo;
    return { tunai: ambil("tunai"), rekening: ambil("rekening"), tiktok: ambil("tiktok"), total: s.total };
  };
  const idKategori = async (u: number) => Object.fromEntries((await L.daftarKategori(db, u)).map((k) => [k.kode ?? k.nama, k.id]));

  beforeAll(async () => {
    const x = buatDb(URL_TES!);
    db = x.db;
    pool = x.pool;
    await pool.query("DROP TABLE IF EXISTS entri, kategori, dompet, pengguna, _migrasi CASCADE");
  });
  afterAll(async () => pool?.end());

  it("data versi lama dipindah ke jenis baru, saldo dan laba tetap sama", async () => {
    // Database versi lama: hanya migrasi pertama
    await pool.query(readFileSync(path.join(FOLDER, "001_awal.sql"), "utf8"));
    await pool.query("CREATE TABLE _migrasi (nama TEXT PRIMARY KEY, dijalankan TIMESTAMPTZ NOT NULL DEFAULT now()); INSERT INTO _migrasi VALUES ('001_awal.sql')");
    const { rows: [p] } = await pool.query("INSERT INTO pengguna (email, nama, hash_sandi) VALUES ('lama@contoh.test', 'Lama', 'x') RETURNING id");
    const d = (await pool.query(
      "INSERT INTO dompet (pengguna_id, nama, jenis, urutan) VALUES ($1,'Tunai','tunai',1),($1,'Rekening / E-wallet','rekening',2),($1,'Saldo TikTok','tiktok',3) RETURNING id, jenis",
      [p.id],
    )).rows.reduce((a: Record<string, number>, r: { id: number; jenis: string }) => ({ ...a, [r.jenis]: r.id }), {});
    const lama = async (jenis: string, isi: Record<string, unknown>) => {
      const kolom = ["pengguna_id", "tanggal", "jenis", ...Object.keys(isi)];
      const nilai = [p.id, H1, jenis, ...Object.values(isi)];
      const { rows } = await pool.query(`INSERT INTO entri (${kolom.join(",")}) VALUES (${kolom.map((_, i) => `$${i + 1}`).join(",")}) RETURNING id`, nilai);
      return rows[0].id as number;
    };
    await lama("penyesuaian", { jumlah: 100000, dompet_id: d.tunai });
    const pesananTt = await lama("penjualan", { jumlah: 30000, bungkus: 2 });
    await lama("penjualan", { jumlah: 15000, bungkus: 1, dompet_id: d.tunai });
    await lama("kirim", { pesanan_id: pesananTt, resi: "JP1", kurir: "J&T" });
    await lama("dana_tiktok", { jumlah: 27000, dompet_id: d.tiktok });
    await lama("tarik_dana", { jumlah: 27000, biaya: 1000, dompet_id: d.tiktok, dompet_tujuan_id: d.rekening });
    await lama("belanja_bahan", { jumlah: 20000, dompet_id: d.tunai });
    await lama("pengeluaran", { jumlah: 5000, dompet_id: d.rekening });
    await lama("catatan", { keterangan: "catatan bebas" });

    // Sebelum: tunai 100+15−20 = 95rb, rekening 26−5 = 21rb, tiktok 0. Laba lama = (15+27) − (20+5+1) = 16rb.
    await migrasi(URL_TES!, () => {});

    expect(await saldo(p.id)).toEqual({ tunai: 95000, rekening: 21000, tiktok: 0, total: 116000 });
    const r = (await L.laporan(db, p.id, H1, H1)).ringkasan;
    expect(r).toMatchObject({ uangMasuk: 42000, uangKeluar: 26000, labaKasar: 16000, modal: 0, prive: 0, penyesuaian: 100000, barangTerjual: 1 });
    const jenis = (await L.jurnalBulan(db, p.id, "2026-12")).map((e) => `${e.jenis}:${e.kategoriNama ?? ""}`).sort();
    expect(jenis).toEqual([
      "arsip_catatan:", "arsip_pesanan:", "arsip_resi:",
      "keluar:Bahan baku", "keluar:Lainnya", "masuk:Hasil jualan", "masuk:Hasil jualan", "penyesuaian:", "pindah:",
    ]);
  });

  it("akun baru punya tiga dompet, kategori bawaan, dan bisa masuk", async () => {
    uid = await buatAkun(db, "bu.ani@contoh.test", "Usaha Bu Ani", "sandi-rahasia-123");
    dompet = Object.fromEntries((await L.daftarDompet(db, uid)).map((d) => [d.jenis, d.id]));
    kat = await idKategori(uid);
    expect(Object.keys(dompet).sort()).toEqual(["rekening", "tiktok", "tunai"]);
    expect(Object.keys(kat).sort()).toEqual(["bahan_baku", "iklan", "jualan", "kemasan", "lainnya", "modal", "ongkir", "prive", "produksi"]);
    expect(await cekMasuk(db, "BU.ANI@contoh.test", "sandi-rahasia-123")).toMatchObject({ id: uid });
    expect(await cekMasuk(db, "bu.ani@contoh.test", "salah")).toBeNull();
  });

  it("menjalankan satu putaran alur dan saldo serta laporan selalu cocok", async () => {
    // Hari 1: saldo awal, belanja bahan, jual langsung
    await L.cocokkanSaldo(db, uid, { [dompet.tunai]: 200000 }, H1);
    await catat({ jenis: "keluar", tanggal: H1, jumlah: "60.000", dompetId: String(dompet.tunai), kategoriId: String(kat.bahan_baku), keterangan: "Belanja di pasar" });
    await catat({ jenis: "keluar", tanggal: H1, jumlah: "10.000", dompetId: String(dompet.tunai), kategoriId: String(kat.kemasan) });
    await catat({ jenis: "masuk", tanggal: H1, jumlah: "15.000", bungkus: "1", dompetId: String(dompet.tunai), kategoriId: String(kat.jualan), keterangan: "Tetangga" });
    expect(await saldo()).toEqual({ tunai: 145000, rekening: 0, tiktok: 0, total: 145000 });

    // Hari 2: dana pesanan TikTok masuk saldo Seller Center, ditarik ke rekening dengan biaya, iklan dari saldo TikTok
    await catat({ jenis: "masuk", tanggal: H2, jumlah: "90.000", bungkus: "5", dompetId: String(dompet.tiktok), kategoriId: String(kat.jualan) });
    await catat({ jenis: "keluar", tanggal: H2, jumlah: "20.000", dompetId: String(dompet.tiktok), kategoriId: String(kat.iklan) });
    await catat({ jenis: "pindah", tanggal: H2, jumlah: "70.000", biaya: "2.500", dompetId: String(dompet.tiktok), dompetTujuanId: String(dompet.rekening) });
    expect(await saldo()).toEqual({ tunai: 145000, rekening: 67500, tiktok: 0, total: 212500 });

    // Hari 3: ambil uang untuk pribadi, tambah modal dari tabungan
    await catat({ jenis: "keluar", tanggal: H3, jumlah: "50.000", dompetId: String(dompet.tunai), kategoriId: String(kat.prive), keterangan: "Belanja rumah" });
    await catat({ jenis: "masuk", tanggal: H3, jumlah: "100.000", dompetId: String(dompet.rekening), kategoriId: String(kat.modal) });

    const lap = await L.laporan(db, uid, H1, H3);
    const r = lap.ringkasan;
    expect(r.uangMasuk).toBe(15000 + 90000);
    expect(r.uangKeluar).toBe(60000 + 10000 + 20000 + 2500);
    expect(r.labaKasar).toBe(105000 - 92500);
    expect(r).toMatchObject({ modal: 100000, prive: 50000, pindahUang: 70000, biayaPindah: 2500, barangTerjual: 6, penyesuaian: 200000 });
    expect(r.perKategori[kat.jualan]).toEqual({ banyak: 2, total: 105000 });

    // Total saldo selalu = laba + modal − prive + penyesuaian
    const s = await saldo();
    expect(s.total).toBe(r.labaKasar + r.modal - r.prive + r.penyesuaian);

    // Laporan per hari dijumlah = laporan tiga hari
    const perHari = await Promise.all([H1, H2, H3].map((h) => L.laporan(db, uid, h, h)));
    expect(perHari.reduce((a, x) => a + x.ringkasan.labaKasar, 0)).toBe(r.labaKasar);

    // File unduhan memuat ringkasan, rincian kategori, dan semua catatan
    const kategori = await L.daftarKategori(db, uid);
    const csv = csvLaporan({ dari: H1, sampai: H3, ...lap }, new Map(Object.entries(dompet).map(([k, v]) => [v, k])), kategori);
    expect(csv).toContain("Laba;12500");
    expect(csv).toContain("Prive (ambil untuk pribadi);Uang keluar;1;50000");
    expect(csv).toContain("Belanja rumah");

    // Samakan saldo: tunai ternyata kurang 5.000 → penyesuaian, laba tidak berubah
    const hasil = await L.cocokkanSaldo(db, uid, { [dompet.tunai]: 90000, [dompet.rekening]: 167500 }, H3);
    expect(hasil).toEqual([{ dompet: "Tunai", selisih: -5000 }]);
    expect((await saldo()).tunai).toBe(90000);
    expect((await L.laporan(db, uid, H1, H3)).ringkasan.labaKasar).toBe(r.labaKasar);
  });

  it("tombol yang tertekan dua kali tidak membuat catatan dobel", async () => {
    const kunci = "11111111-2222-4333-8444-555555555555";
    const isian = { jenis: "keluar", tanggal: H3, jumlah: "7.000", dompetId: String(dompet.tunai), kategoriId: String(kat.ongkir), kunci };
    const sebelum = (await saldo()).tunai;
    const [a, b] = await Promise.all([catat(isian), catat(isian)]);
    expect(a).toBe(b);
    expect((await saldo()).tunai).toBe(sebelum - 7000);

    const kunciSamakan = "99999999-2222-4333-8444-555555555555";
    const [x, y] = await Promise.all([
      L.cocokkanSaldo(db, uid, { [dompet.tunai]: 100000 }, H3, kunciSamakan),
      L.cocokkanSaldo(db, uid, { [dompet.tunai]: 100000 }, H3, kunciSamakan),
    ]);
    expect([...x, ...y]).toHaveLength(1);
    expect((await saldo()).tunai).toBe(100000);
  });

  it("pindah uang ditolak kalau saldo asal tidak cukup", async () => {
    const baca = bacaFormEntri({ jenis: "pindah", tanggal: H3, jumlah: "1.000", dompetId: String(dompet.tiktok), dompetTujuanId: String(dompet.rekening) });
    if ("galat" in baca) throw new Error(baca.galat);
    const r = await L.simpanEntri(db, uid, baca.data);
    expect(r).toHaveProperty("galat");
    expect("galat" in r && r.galat).toContain("Saldo TikTok");
  });

  it("mengubah dan menghapus catatan langsung tercermin di saldo", async () => {
    const id = await catat({ jenis: "keluar", tanggal: H3, jumlah: "1.000", dompetId: String(dompet.tunai), kategoriId: String(kat.lainnya) });
    const sebelum = (await saldo()).tunai;
    const baca = bacaFormEntri({ jenis: "keluar", tanggal: H3, jumlah: "3.000", dompetId: String(dompet.tunai), kategoriId: String(kat.lainnya) });
    if ("galat" in baca) throw new Error(baca.galat);
    await L.simpanEntri(db, uid, baca.data, id);
    expect((await saldo()).tunai).toBe(sebelum - 2000);
    expect(await L.hapusEntri(db, uid, id)).toBe(true);
    expect((await saldo()).tunai).toBe(sebelum + 1000);
  });

  it("jenis catatan tidak bisa diganti, kategori harus searah", async () => {
    const id = await catat({ jenis: "keluar", tanggal: H3, jumlah: "1.000", dompetId: String(dompet.tunai), kategoriId: String(kat.lainnya) });
    const ubah = bacaFormEntri({ jenis: "masuk", tanggal: H3, jumlah: "1000", dompetId: String(dompet.tunai), kategoriId: String(kat.jualan) });
    if ("galat" in ubah) throw new Error(ubah.galat);
    expect(await L.simpanEntri(db, uid, ubah.data, id)).toHaveProperty("galat");
    const salahArah = bacaFormEntri({ jenis: "masuk", tanggal: H3, jumlah: "1000", dompetId: String(dompet.tunai), kategoriId: String(kat.bahan_baku) });
    if ("galat" in salahArah) throw new Error(salahArah.galat);
    expect(await L.simpanEntri(db, uid, salahArah.data)).toHaveProperty("galat");
  });

  it("mengatur kategori: tambah, ganti nama, sembunyikan, hapus, dan yang terkunci aman", async () => {
    expect(await L.tambahKategori(db, uid, "keluar", "Sewa tempat")).toEqual({});
    expect(await L.tambahKategori(db, uid, "keluar", "sewa TEMPAT")).toHaveProperty("galat");
    kat = await idKategori(uid);
    expect(await L.gantiNamaKategori(db, uid, kat["Sewa tempat"], "Sewa kios")).toEqual({});
    expect(await L.gantiNamaKategori(db, uid, kat.prive, "Jajan")).toHaveProperty("galat");
    expect(await L.aturTampilKategori(db, uid, kat.modal, false)).toHaveProperty("galat");
    expect(await L.hapusKategori(db, uid, kat.prive)).toHaveProperty("galat");

    // Kategori yang sudah dipakai tidak bisa dihapus, tapi bisa disembunyikan dan tidak bisa dipakai lagi
    expect(await L.hapusKategori(db, uid, kat.iklan)).toHaveProperty("galat");
    expect(await L.aturTampilKategori(db, uid, kat.iklan, false)).toEqual({});
    expect((await L.daftarKategori(db, uid, false)).map((k) => k.id)).not.toContain(kat.iklan);
    const baca = bacaFormEntri({ jenis: "keluar", tanggal: H3, jumlah: "1000", dompetId: String(dompet.tunai), kategoriId: String(kat.iklan) });
    if ("galat" in baca) throw new Error(baca.galat);
    expect(await L.simpanEntri(db, uid, baca.data)).toHaveProperty("galat");
    expect(await L.aturTampilKategori(db, uid, kat.iklan, true)).toEqual({});

    // Yang belum dipakai bisa dihapus
    expect(await L.hapusKategori(db, uid, kat["Sewa tempat"])).toEqual({});
    // Kategori usaha terakhir yang tampil tidak bisa disembunyikan
    expect(await L.aturTampilKategori(db, uid, kat.jualan, false)).toHaveProperty("galat");
  });

  it("data pengguna lain tidak bisa disentuh", async () => {
    const lain = await buatAkun(db, "orang.lain@contoh.test", "Lain", "sandi-lain-123");
    const dompetLain = (await L.daftarDompet(db, lain))[0].id;
    const katLain = await idKategori(lain);
    const milikku = (await L.jurnalBulan(db, uid, "2026-12"))[0];
    // Pakai dompet atau kategori orang lain → ditolak
    const a = bacaFormEntri({ jenis: "keluar", tanggal: H3, jumlah: "1000", dompetId: String(dompetLain), kategoriId: String(kat.lainnya) });
    const b = bacaFormEntri({ jenis: "keluar", tanggal: H3, jumlah: "1000", dompetId: String(dompet.tunai), kategoriId: String(katLain.lainnya) });
    if ("galat" in a || "galat" in b) throw new Error("isian");
    expect(await L.simpanEntri(db, uid, a.data)).toHaveProperty("galat");
    expect(await L.simpanEntri(db, uid, b.data)).toHaveProperty("galat");
    // Hapus / lihat / ubah catatan dan kategori orang lain → tidak bisa
    expect(await L.hapusEntri(db, lain, milikku.id)).toBe(false);
    expect(await L.ambilEntri(db, lain, milikku.id)).toBeNull();
    expect(await L.hapusKategori(db, lain, kat.ongkir)).toHaveProperty("galat");
    expect(await L.gantiNamaKategori(db, lain, kat.ongkir, "x")).toHaveProperty("galat");
  });
});
