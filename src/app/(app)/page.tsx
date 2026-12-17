import Link from "next/link";
import { keluar } from "../aksi";
import { ambilDb } from "@/lib/db";
import { wajibMasuk } from "@/lib/sesi";
import { jurnalBulan, laporan, pesananBelumKirim, saldoDompet } from "@/lib/layanan";
import { rupiah } from "@/lib/uang";
import { formatBulan, formatTanggal, geserBulan, hariIni, hitungRentang } from "@/lib/tanggal";
import { JENIS, adalahJenis } from "@/lib/jenis";
import { DaftarJurnal } from "@/komponen/DaftarJurnal";
import { Maskot } from "@/komponen/Maskot";
import { Perayaan } from "@/komponen/Perayaan";
import { jamSekarang, komentarHariIni, motivasiHariIni, salamWaktu } from "@/lib/sapaan";

export default async function Beranda({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const p = await wajibMasuk();
  const db = ambilDb();
  const hari = hariIni();
  const bulan = sp.bulan && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.bulan) ? sp.bulan : hari.slice(0, 7);
  const bulanIni = hitungRentang("bulan");

  const [saldo, jurnal, belumKirim, lapHari, lapBulan] = await Promise.all([
    saldoDompet(db, p.id),
    jurnalBulan(db, p.id, bulan),
    pesananBelumKirim(db, p.id),
    laporan(db, p.id, hari, hari),
    laporan(db, p.id, bulanIni.dari, bulanIni.sampai),
  ]);
  const namaDompet = new Map(saldo.daftar.map((d) => [d.id, d.nama]));
  const tersimpan = sp.tersimpan && adalahJenis(sp.tersimpan) ? JENIS[sp.tersimpan].label : null;
  const reaksi = sp.tersimpan && adalahJenis(sp.tersimpan) ? sp.tersimpan : sp.terhapus ? "terhapus" : null;
  const { salam, ikon } = salamWaktu(jamSekarang());

  return (
    <>
      <Perayaan jenis={reaksi} />
      <div className="atas">
        <div className="redup">{formatTanggal(hari, true)}</div>
        <form action={keluar}><button className="tombol kecil">Keluar 👋</button></form>
      </div>

      <section className="kartu sapaan">
        <h1>{salam}, {p.nama} {ikon}</h1>
        <Maskot ukuran={92} samping bergulir={motivasiHariIni(hari)} jeda={5000} />
      </section>

      {tersimpan ? <p className="sukses" role="status">💗 {tersimpan} tersimpan.</p> : null}
      {sp.terhapus ? <p className="sukses" role="status">✓ Catatan dihapus.</p> : null}

      <section className="kartu">
        <div className="baris">
          <span className="redup"><b>💰 Total uang sekarang</b></span>
          <Link href="/cocokkan" className="redup tautan">⚖️ Cocokkan</Link>
        </div>
        <div className="angka besar">{rupiah(saldo.total)}</div>
        <div className="grid3" style={{ marginTop: 10 }}>
          {saldo.daftar.map((d) => (
            <div key={d.id} className="kotak-kecil">
              <div className="label">{d.nama}</div>
              <div className="angka">{rupiah(d.saldo)}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="kartu">
        <div className="redup"><b>🌷 Hari ini</b></div>
        <div className="grid3" style={{ marginTop: 6 }}>
          <div className="kotak-kecil"><div className="label">Masuk</div><div className="angka masuk">{rupiah(lapHari.ringkasan.uangMasuk)}</div></div>
          <div className="kotak-kecil"><div className="label">Keluar</div><div className="angka keluar">{rupiah(lapHari.ringkasan.uangKeluar)}</div></div>
          <div className="kotak-kecil"><div className="label">Laba kasar</div><div className="angka">{rupiah(lapHari.ringkasan.labaKasar)}</div></div>
        </div>
        <p style={{ margin: "10px 0 0", fontWeight: 700 }}>{komentarHariIni(lapHari.ringkasan)}</p>
        <div className="redup" style={{ marginTop: 4 }}>
          Bulan ini: laba kasar <b>{rupiah(lapBulan.ringkasan.labaKasar)}</b> · {lapBulan.ringkasan.jumlahPesanan} pesanan
        </div>
      </section>

      {belumKirim.length ? (
        <section className="kartu peringatan">
          <b>📦 {belumKirim.length} pesanan belum dikirim</b>
          <div className="redup">Paketnya udah nungguin kamu nih 🥺</div>
          {belumKirim.slice(0, 5).map((ps) => (
            <div key={ps.id} className="baris" style={{ marginTop: 8 }}>
              <span>{ps.keterangan || "Pesanan"} <span className="redup">· {formatTanggal(ps.tanggal)}</span></span>
              <Link className="tombol kecil" href={`/catat?jenis=kirim&pesanan=${ps.id}`}>Catat resi</Link>
            </div>
          ))}
        </section>
      ) : null}

      <Link href="/catat" className="tombol utama penuh besar-catat">＋ Catat sesuatu 💗</Link>

      <div className="baris" style={{ marginTop: 22 }}>
        <Link className="tombol kecil" href={`/?bulan=${geserBulan(bulan, -1)}`} aria-label="Bulan sebelumnya">‹</Link>
        <h2 style={{ margin: 0, textAlign: "center" }}>📔 Jurnal {formatBulan(bulan)}</h2>
        <Link className="tombol kecil" href={`/?bulan=${geserBulan(bulan, 1)}`} aria-label="Bulan berikutnya">›</Link>
      </div>
      <DaftarJurnal daftar={jurnal} dompet={namaDompet} />
    </>
  );
}
