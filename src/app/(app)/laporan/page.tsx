import Link from "next/link";
import { ambilDb } from "@/lib/db";
import { wajibMasuk } from "@/lib/sesi";
import { daftarDompet, laporan } from "@/lib/layanan";
import { formatTanggal, hitungRentang } from "@/lib/tanggal";
import { JENIS, adalahJenis } from "@/lib/jenis";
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
  const [lap, dompet] = await Promise.all([laporan(db, p.id, r.dari, r.sampai), daftarDompet(db, p.id)]);
  const s = lap.ringkasan;
  const nama = new Map(dompet.map((d) => [d.id, d.nama]));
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
          <div className="kotak-kecil"><div className="label">Laba kasar</div><div className="angka">{rupiah(s.labaKasar)}</div></div>
        </div>
      </section>

      <section className="kartu">
        <b>🛒 Penjualan</b>
        <table>
          <tbody>
            <tr><td>Jumlah pesanan</td><td className="kanan">{s.jumlahPesanan}</td></tr>
            <tr><td>Barang terjual (pcs)</td><td className="kanan">{s.jumlahBungkus}</td></tr>
            <tr><td>Omzet pesanan <div className="redup">Info penjualan, bukan uang masuk</div></td><td className="kanan">{rupiah(s.omzetPesanan)}</td></tr>
            <tr><td>Pesanan lewat TikTok</td><td className="kanan">{rupiah(s.omzetLewatTiktok)}</td></tr>
            <tr><td>Dana TikTok masuk <div className="redup">Sudah dipotong biaya TikTok</div></td><td className="kanan">{rupiah(s.danaTiktokMasuk)}</td></tr>
            <tr><td>Tarik dana ke rekening/tunai <div className="redup">Hanya pindah saldo</div></td><td className="kanan">{rupiah(s.pindahSaldo)}</td></tr>
            <tr><td>Biaya tarik dana</td><td className="kanan">{rupiah(s.biayaTarik)}</td></tr>
            {s.penyesuaian ? <tr><td>Penyesuaian saldo <div className="redup">Tidak dihitung ke laba</div></td><td className="kanan">{rupiah(s.penyesuaian)}</td></tr> : null}
          </tbody>
        </table>
      </section>

      <section className="kartu">
        <b>🧾 Rincian per jenis</b>
        <table>
          <thead><tr><th>Jenis</th><th className="kanan">Banyak</th><th className="kanan">Jumlah</th></tr></thead>
          <tbody>
            {Object.entries(s.perJenis).map(([j, v]) => (
              <tr key={j}>
                <td>{adalahJenis(j) ? `${JENIS[j].ikon} ${JENIS[j].label}` : j}</td>
                <td className="kanan">{v.banyak}</td>
                <td className="kanan">{j === "kirim" || j === "catatan" ? "–" : rupiah(v.total)}</td>
              </tr>
            ))}
            {!Object.keys(s.perJenis).length ? <tr><td colSpan={3} className="redup">Belum ada catatan di rentang ini. Santai dulu ☁️</td></tr> : null}
          </tbody>
        </table>
      </section>

      <section className="kartu">
        <b>📦 Resi dikirim ({lap.resi.length})</b>
        <div className="gulir">
          <table>
            <thead><tr><th>Tanggal</th><th>Kurir</th><th>Resi</th><th>Pesanan</th></tr></thead>
            <tbody>
              {lap.resi.map((e) => (
                <tr key={e.id}>
                  <td>{formatTanggal(e.tanggal)}</td>
                  <td>{e.kurir ?? "–"}</td>
                  <td style={{ overflowWrap: "anywhere" }}>{e.resi}</td>
                  <td>{e.pesanan ? `${e.pesanan.keterangan || "Pesanan"} (${rupiah(e.pesanan.jumlah)})` : "–"}</td>
                </tr>
              ))}
              {!lap.resi.length ? <tr><td colSpan={4} className="redup">Belum ada resi. Paketnya masih bobo 😴</td></tr> : null}
            </tbody>
          </table>
        </div>
      </section>

      <section className="kartu hanya-cetak">
        <b>Semua catatan</b>
        <table>
          <thead><tr><th>Tanggal</th><th>Jenis</th><th>Keterangan</th><th>Dompet</th><th className="kanan">Jumlah</th></tr></thead>
          <tbody>
            {[...lap.daftar].reverse().map((e) => (
              <tr key={e.id}>
                <td>{e.tanggal}</td>
                <td>{adalahJenis(e.jenis) ? JENIS[e.jenis].label : e.jenis}</td>
                <td>{e.jenis === "kirim" ? [e.kurir, e.resi].filter(Boolean).join(" ") : e.keterangan}</td>
                <td>{e.jenis === "penjualan" && !e.dompetId ? "Lewat TikTok" : e.dompetId ? nama.get(e.dompetId) : ""}</td>
                <td className="kanan">{e.jenis === "kirim" || e.jenis === "catatan" ? "" : rupiah(e.jumlah)}</td>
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
