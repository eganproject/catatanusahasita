import Link from "next/link";
import { ambilDb } from "@/lib/db";
import { wajibMasuk } from "@/lib/sesi";
import { daftarDompet, daftarKategori, laporan } from "@/lib/layanan";
import { formatTanggal, hitungRentang } from "@/lib/tanggal";
import { JENIS, adalahArsip, adalahJenis } from "@/lib/jenis";
import { rupiah } from "@/lib/uang";
import { TombolCetak } from "@/komponen/TombolCetak";

const PILIHAN = [
  { kode: "hari", label: "Hari ini" },
  { kode: "minggu", label: "Minggu ini" },
  { kode: "bulan", label: "Bulan ini" },
  { kode: "pilih", label: "Pilih tanggal" },
];

export default async function Laporan({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const p = await wajibMasuk();
  const db = ambilDb();
  const r = hitungRentang(sp.rentang ?? "bulan", sp.dari, sp.sampai);
  const [lap, dompet, kategori] = await Promise.all([laporan(db, p.id, r.dari, r.sampai), daftarDompet(db, p.id), daftarKategori(db, p.id)]);
  const s = lap.ringkasan;
  const nama = new Map(dompet.map((d) => [d.id, d.nama]));
  const rincian = (arah: string) =>
    kategori.filter((k) => k.arah === arah && s.perKategori[k.id]).map((k) => ({ ...k, ...s.perKategori[k.id] }));
  const masuk = rincian("masuk");
  const keluar = rincian("keluar");
  const qs = new URLSearchParams({ rentang: r.kode, dari: r.dari, sampai: r.sampai }).toString();

  return (
    <>
      <h1>📈 Laporan cuan</h1>
      <div className="tidak-dicetak">
        {PILIHAN.map((x) => (
          <Link key={x.kode} href={`/laporan?rentang=${x.kode}`} className={`chip ${r.kode === x.kode ? "aktif" : ""}`}>{x.label}</Link>
        ))}
        {(sp.rentang === "pilih" || r.kode === "pilih") && (
          <form className="kartu" method="get" action="/laporan" style={{ marginTop: 8 }}>
            <input type="hidden" name="rentang" value="pilih" />
            <div className="grid2">
              <label className="isian">Dari<input type="date" name="dari" defaultValue={r.dari} required /></label>
              <label className="isian">Sampai<input type="date" name="sampai" defaultValue={r.sampai} required /></label>
            </div>
            <button className="tombol penuh">Tampilkan 🔍</button>
          </form>
        )}
      </div>

      <p className="redup">{p.nama} · {r.label} ({formatTanggal(r.dari)} – {formatTanggal(r.sampai)})</p>

      <section className="kartu">
        <div className="grid3">
          <div className="kotak-kecil"><div className="label">Uang masuk</div><div className="angka masuk">{rupiah(s.uangMasuk)}</div></div>
          <div className="kotak-kecil"><div className="label">Uang keluar</div><div className="angka keluar">{rupiah(s.uangKeluar)}</div></div>
          <div className="kotak-kecil"><div className="label">Laba</div><div className="angka">{rupiah(s.labaKasar)}</div></div>
        </div>
      </section>

      <p className="redup" style={{ marginTop: -4 }}>Laba = uang masuk usaha − uang keluar usaha. Tambah modal dan prive tidak ikut dihitung.</p>

      {[{ judul: "💰 Uang masuk per kategori", isi: masuk }, { judul: "💸 Uang keluar per kategori", isi: keluar }].map((bag) => (
        <section key={bag.judul} className="kartu">
          <b>{bag.judul}</b>
          <table>
            <thead><tr><th>Kategori</th><th className="kanan">Banyak</th><th className="kanan">Jumlah</th></tr></thead>
            <tbody>
              {bag.isi.map((k) => (
                <tr key={k.id}>
                  <td>{k.nama}{k.sifat !== "usaha" ? <div className="redup">Uang pribadi, tidak dihitung laba</div> : null}</td>
                  <td className="kanan">{k.banyak}</td>
                  <td className="kanan">{rupiah(k.total)}</td>
                </tr>
              ))}
              {!bag.isi.length ? <tr><td colSpan={3} className="redup">Belum ada di rentang ini. Santai dulu ☁️</td></tr> : null}
            </tbody>
          </table>
        </section>
      ))}

      <section className="kartu">
        <b>🧾 Lainnya</b>
        <table>
          <tbody>
            <tr><td>Tambah modal <div className="redup">Uang pribadi yang masuk ke usaha</div></td><td className="kanan">{rupiah(s.modal)}</td></tr>
            <tr><td>Prive <div className="redup">Uang usaha yang diambil untuk pribadi</div></td><td className="kanan">{rupiah(s.prive)}</td></tr>
            <tr><td>Pindah uang <div className="redup">Hanya pindah tempat, bukan pemasukan</div></td><td className="kanan">{rupiah(s.pindahUang)}</td></tr>
            <tr><td>Biaya pindah uang <div className="redup">Sudah termasuk uang keluar</div></td><td className="kanan">{rupiah(s.biayaPindah)}</td></tr>
            {s.barangTerjual ? <tr><td>Barang terjual (pcs)</td><td className="kanan">{s.barangTerjual}</td></tr> : null}
            {s.penyesuaian ? <tr><td>Penyesuaian saldo <div className="redup">Tidak dihitung ke laba</div></td><td className="kanan">{rupiah(s.penyesuaian)}</td></tr> : null}
          </tbody>
        </table>
      </section>

      <section className="kartu hanya-cetak">
        <b>Semua catatan</b>
        <table>
          <thead><tr><th>Tanggal</th><th>Jenis</th><th>Keterangan</th><th>Dompet</th><th className="kanan">Jumlah</th></tr></thead>
          <tbody>
            {[...lap.daftar].reverse().map((e) => (
              <tr key={e.id}>
                <td>{e.tanggal}</td>
                <td>{adalahJenis(e.jenis) ? JENIS[e.jenis].label : e.jenis}{e.kategoriNama ? ` · ${e.kategoriNama}` : ""}</td>
                <td>{e.jenis === "arsip_resi" ? [e.kurir, e.resi].filter(Boolean).join(" ") : e.keterangan}</td>
                <td>{e.jenis === "pindah" ? `${nama.get(e.dompetId ?? 0) ?? ""} → ${nama.get(e.dompetTujuanId ?? 0) ?? ""}` : e.dompetId ? nama.get(e.dompetId) : ""}</td>
                <td className="kanan">{adalahArsip(e.jenis) ? "" : rupiah(e.jumlah)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="grid2 tidak-dicetak">
        <a className="tombol" href={`/laporan/unduh?${qs}`}>⬇️ Unduh Excel (CSV)</a>
        <TombolCetak />
      </div>
    </>
  );
}
