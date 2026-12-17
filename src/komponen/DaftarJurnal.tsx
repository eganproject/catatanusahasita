import Link from "next/link";
import { JENIS, adalahArsip, adalahJenis } from "@/lib/jenis";
import { ringkasPerHari } from "@/lib/hitung";
import { rupiah } from "@/lib/uang";
import { formatTanggal } from "@/lib/tanggal";
import type { EntriLengkap } from "@/lib/layanan";
import { GambarMaskot } from "./Maskot";

type NamaDompet = Map<number, string>;

function Nilai({ e, dompet }: { e: EntriLengkap; dompet: NamaDompet }) {
  const nama = (id: number | null) => (id ? dompet.get(id) ?? "" : "");
  switch (e.jenis) {
    case "masuk":
      return <><div className="angka masuk">+{rupiah(e.jumlah)}</div><div className="redup">{nama(e.dompetId)}</div></>;
    case "keluar":
      return <><div className="angka keluar">−{rupiah(e.jumlah)}</div><div className="redup">{nama(e.dompetId)}</div></>;
    case "pindah":
      return <><div className="angka">{rupiah(e.jumlah)}</div><div className="redup">{nama(e.dompetId)} → {nama(e.dompetTujuanId)}</div>{e.biaya ? <div className="keluar redup">biaya −{rupiah(e.biaya)}</div> : null}</>;
    case "penyesuaian":
      return <><div className={`angka ${e.jumlah >= 0 ? "masuk" : "keluar"}`}>{e.jumlah >= 0 ? "+" : "−"}{rupiah(Math.abs(e.jumlah))}</div><div className="redup">{nama(e.dompetId)}</div></>;
    default:
      return null;
  }
}

/** Judul baris: untuk uang masuk/keluar pakai nama kategorinya, supaya langsung kelihatan untuk apa. */
function judul(e: EntriLengkap) {
  if ((e.jenis === "masuk" || e.jenis === "keluar") && e.kategoriNama) return e.kategoriNama;
  return adalahJenis(e.jenis) ? JENIS[e.jenis].label : e.jenis;
}

function Keterangan({ e }: { e: EntriLengkap }) {
  const arsip = adalahArsip(e.jenis);
  return (
    <>
      {e.jenis === "arsip_resi" ? <div className="ket">{[e.kurir, e.resi].filter(Boolean).join(" · ")}</div> : null}
      {e.keterangan ? <div className="ket">{e.keterangan}</div> : null}
      {e.jenis === "masuk" && e.bungkus ? <div className="ket">{e.bungkus} pcs</div> : null}
      {e.sifat === "modal" || e.sifat === "prive" ? <span className="lencana oranye">Uang pribadi, tidak dihitung laba</span> : null}
      {arsip ? <span className="lencana">Catatan lama, tanpa uang</span> : null}
    </>
  );
}

export function DaftarJurnal({ daftar, dompet }: { daftar: EntriLengkap[]; dompet: NamaDompet }) {
  if (!daftar.length) {
    return (
      <div className="kartu kosong">
        <div className="maskot-tengah"><GambarMaskot ukuran={72} /></div>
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
            const ikon = e.sifat === "prive" ? "🏠" : e.sifat === "modal" ? "🪙" : j.ikon;
            return (
              <Link key={e.id} href={`/entri/${e.id}`} className="entri">
                <span className="ikon" aria-hidden>{ikon}</span>
                <span className="isi">
                  <div className="judul">{judul(e)}</div>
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
