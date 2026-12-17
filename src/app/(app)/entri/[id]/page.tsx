import Link from "next/link";
import { notFound } from "next/navigation";
import { ambilDb } from "@/lib/db";
import { wajibMasuk } from "@/lib/sesi";
import { ambilEntri, daftarDompet, pesananBelumKirim } from "@/lib/layanan";
import { JENIS, adalahJenis } from "@/lib/jenis";
import { formatTanggal } from "@/lib/tanggal";
import { rupiah } from "@/lib/uang";
import { FormEntri } from "@/komponen/FormEntri";
import { TombolHapus } from "@/komponen/TombolHapus";

export default async function UbahEntri({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const p = await wajibMasuk();
  const db = ambilDb();
  const e = await ambilEntri(db, p.id, Number(id));
  if (!e || !adalahJenis(e.jenis)) notFound();
  const jenis = e.jenis;

  if (jenis === "penyesuaian") {
    return (
      <>
        <Link href="/" className="redup tautan">‹ Beranda</Link>
        <h1>{JENIS[jenis].ikon} {JENIS[jenis].label}</h1>
        <div className="kartu">
          <p className="angka besar">{rupiah(e.jumlah)}</p>
          <p className="redup">{formatTanggal(e.tanggal, true)}</p>
          <p className="redup">{e.keterangan}</p>
          <p>Penyesuaian dibuat dari Cocokkan saldo. Kalau keliru, hapus lalu cocokkan lagi.</p>
          <TombolHapus id={e.id} />
        </div>
      </>
    );
  }

  const [dompet, belum] = await Promise.all([daftarDompet(db, p.id), jenis === "kirim" ? pesananBelumKirim(db, p.id) : Promise.resolve([])]);
  const pilihanPesanan = belum.map((b) => ({ id: b.id, label: `${formatTanggal(b.tanggal)} · ${b.keterangan || "Pesanan"} · ${rupiah(b.jumlah)}` }));
  if (jenis === "kirim" && e.pesananId && !pilihanPesanan.some((x) => x.id === e.pesananId)) {
    const ps = await ambilEntri(db, p.id, e.pesananId);
    if (ps) pilihanPesanan.unshift({ id: ps.id, label: `${formatTanggal(ps.tanggal)} · ${ps.keterangan || "Pesanan"} · ${rupiah(ps.jumlah)}` });
  }

  return (
    <>
      <Link href="/" className="redup tautan">‹ Beranda</Link>
      <h1>{JENIS[jenis].ikon} Ubah {JENIS[jenis].label.toLowerCase()}</h1>
      {jenis === "penjualan" ? (
        <p><Link className="tombol penuh" href={`/catat?jenis=kirim&pesanan=${e.id}`}>📦 Catat resi untuk pesanan ini</Link></p>
      ) : null}
      <div className="kartu">
        <FormEntri jenis={jenis} awal={{ ...e, id: e.id }} dompet={dompet.map((d) => ({ id: d.id, nama: d.nama, jenis: d.jenis }))} pesanan={pilihanPesanan} />
      </div>
      <TombolHapus id={e.id} />
    </>
  );
}
