import Link from "next/link";
import { ambilDb } from "@/lib/db";
import { wajibMasuk } from "@/lib/sesi";
import { daftarDompet, pesananBelumKirim } from "@/lib/layanan";
import { JENIS, JENIS_PILIHAN, adalahJenis } from "@/lib/jenis";
import { hariIni, formatTanggal } from "@/lib/tanggal";
import { rupiah } from "@/lib/uang";
import { FormEntri } from "@/komponen/FormEntri";

export default async function Catat({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const jenis = sp.jenis && adalahJenis(sp.jenis) && sp.jenis !== "penyesuaian" ? sp.jenis : null;

  if (!jenis) {
    return (
      <>
        <h1>Mau catat apa hari ini? ✍️</h1>
        <p className="redup" style={{ marginTop: -6 }}>Pilih satu, isi sedikit, beres. Gampang kok 💗</p>
        <div className="pilih-jenis">
          {JENIS_PILIHAN.map((j) => (
            <Link key={j} href={`/catat?jenis=${j}`}>
              <span className="ikon" aria-hidden>{JENIS[j].ikon}</span>
              <b>{JENIS[j].label}</b>
              <span className="redup">{JENIS[j].ket}</span>
            </Link>
          ))}
          <Link href="/cocokkan">
            <span className="ikon" aria-hidden>⚖️</span>
            <b>Cocokkan saldo</b>
            <span className="redup">Samakan dengan uang asli</span>
          </Link>
        </div>
      </>
    );
  }

  const p = await wajibMasuk();
  const db = ambilDb();
  const [dompet, belum] = await Promise.all([daftarDompet(db, p.id), jenis === "kirim" ? pesananBelumKirim(db, p.id) : Promise.resolve([])]);
  const pesananId = sp.pesanan && /^\d+$/.test(sp.pesanan) ? Number(sp.pesanan) : null;

  return (
    <>
      <Link href="/catat" className="redup tautan">‹ Kembali</Link>
      <h1>{JENIS[jenis].ikon} {JENIS[jenis].label}</h1>
      <div className="kartu">
        <FormEntri
          jenis={jenis}
          awal={{ tanggal: hariIni(), pesananId }}
          dompet={dompet.map((d) => ({ id: d.id, nama: d.nama, jenis: d.jenis }))}
          pesanan={belum.map((b) => ({ id: b.id, label: `${formatTanggal(b.tanggal)} · ${b.keterangan || "Pesanan"} · ${rupiah(b.jumlah)}` }))}
        />
      </div>
    </>
  );
}
