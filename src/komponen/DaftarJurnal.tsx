import Link from "next/link";
import { JENIS, adalahJenis } from "@/lib/jenis";
import { ringkasPerHari } from "@/lib/hitung";
import { rupiah } from "@/lib/uang";
import { formatTanggal } from "@/lib/tanggal";
import type { EntriLengkap } from "@/lib/layanan";
import { GambarBasreng } from "./Maskot";

type NamaDompet = Map<number, string>;

function Nilai({ e, dompet }: { e: EntriLengkap; dompet: NamaDompet }) {
  const nama = (id: number | null) => (id ? dompet.get(id) ?? "" : "");
  switch (e.jenis) {
    case "penjualan":
      return e.dompetId
        ? <><div className="angka masuk">+{rupiah(e.jumlah)}</div><div className="redup">{nama(e.dompetId)}</div></>
        : <><div className="angka">{rupiah(e.jumlah)}</div><div className="redup">cair lewat TikTok</div></>;
    case "dana_tiktok":
      return <><div className="angka masuk">+{rupiah(e.jumlah)}</div><div className="redup">{nama(e.dompetId)}</div></>;
    case "pengeluaran":
    case "belanja_bahan":
      return <><div className="angka keluar">−{rupiah(e.jumlah)}</div><div className="redup">{nama(e.dompetId)}</div></>;
    case "tarik_dana":
      return <><div className="angka">{rupiah(e.jumlah)}</div><div className="redup">→ {nama(e.dompetTujuanId)}</div>{e.biaya ? <div className="keluar redup">biaya −{rupiah(e.biaya)}</div> : null}</>;
    case "penyesuaian":
      return <><div className={`angka ${e.jumlah >= 0 ? "masuk" : "keluar"}`}>{e.jumlah >= 0 ? "+" : "−"}{rupiah(Math.abs(e.jumlah))}</div><div className="redup">{nama(e.dompetId)}</div></>;
    default:
      return null;
  }
}

function Keterangan({ e }: { e: EntriLengkap }) {
  if (e.jenis === "kirim") {
    return (
      <>
        <div className="ket">{[e.kurir, e.resi].filter(Boolean).join(" · ")}</div>
        <div className="ket">{e.pesanan ? `Pesanan: ${e.pesanan.keterangan || rupiah(e.pesanan.jumlah)}` : "Tanpa pesanan"}{e.keterangan ? ` · ${e.keterangan}` : ""}</div>
      </>
    );
  }
  return (
    <>
      {e.keterangan ? <div className="ket">{e.keterangan}</div> : null}
      {e.jenis === "penjualan" && e.bungkus ? <div className="ket">{e.bungkus} bungkus</div> : null}
      {e.jenis === "penjualan" ? (
        e.pengiriman
          ? <span className="lencana hijau">{`Dikirim · ${[e.pengiriman.kurir, e.pengiriman.resi].filter(Boolean).join(" ")}`}</span>
          : <span className="lencana oranye">Belum dikirim</span>
      ) : null}
    </>
  );
}

export function DaftarJurnal({ daftar, dompet }: { daftar: EntriLengkap[]; dompet: NamaDompet }) {
  if (!daftar.length) {
    return (
      <div className="kartu kosong">
        <div className="maskot-tengah"><GambarBasreng ukuran={72} /></div>
        <p><b>Jurnalnya masih kosong nih</b></p>
        <p className="redup">Tekan ＋ Catat buat mulai. Aku temenin kok 💗</p>
      </div>
    );
  }
  return (
    <>
      {ringkasPerHari(daftar).map(({ tanggal, isi, ringkasan }) => (
        <section key={tanggal} className="hari">
          <div className="hari-kepala">
            <b>{formatTanggal(tanggal, true)}</b>
            <span>
              <span className="masuk">+{rupiah(ringkasan.uangMasuk)}</span> · <span className="keluar">−{rupiah(ringkasan.uangKeluar)}</span>
            </span>
          </div>
          {isi.map((e) => {
            const j = adalahJenis(e.jenis) ? JENIS[e.jenis] : { ikon: "•", label: e.jenis };
            return (
              <Link key={e.id} href={`/entri/${e.id}`} className="entri">
                <span className="ikon" aria-hidden>{j.ikon}</span>
                <span className="isi">
                  <div className="judul">{j.label}</div>
                  <Keterangan e={e} />
                </span>
                <span className="nilai"><Nilai e={e} dompet={dompet} /></span>
              </Link>
            );
          })}
        </section>
      ))}
    </>
  );
}
