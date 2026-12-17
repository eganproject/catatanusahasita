import Link from "next/link";
import { notFound } from "next/navigation";
import { ambilDb } from "@/lib/db";
import { wajibMasuk } from "@/lib/sesi";
import { ambilEntri, daftarDompet, daftarKategori } from "@/lib/layanan";
import { JENIS, adalahArsip, adalahJenis, adalahJenisPilihan } from "@/lib/jenis";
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

  if (!adalahJenisPilihan(jenis)) {
    // Penyesuaian dan arsip catatan lama: hanya bisa dilihat dan dihapus
    const arsip = adalahArsip(jenis);
    return (
      <>
        <Link href="/" className="redup tautan">‹ Beranda</Link>
        <h1>{JENIS[jenis].ikon} {JENIS[jenis].label}</h1>
        <div className="kartu">
          {!arsip || e.jumlah ? <p className="angka besar">{rupiah(e.jumlah)}</p> : null}
          <p className="redup">{formatTanggal(e.tanggal, true)}</p>
          {e.resi ? <p>Resi: {[e.kurir, e.resi].filter(Boolean).join(" · ")}</p> : null}
          {e.keterangan ? <p className="redup">{e.keterangan}</p> : null}
          <p>
            {arsip
              ? "Ini catatan lama dari sebelum aplikasi disederhanakan. Tidak memengaruhi saldo atau laba. Simpan sebagai arsip, atau hapus kalau tidak perlu."
              : "Penyesuaian dibuat dari Samakan saldo. Kalau keliru, hapus lalu samakan lagi."}
          </p>
          <TombolHapus id={e.id} />
        </div>
      </>
    );
  }

  const [dompet, kategori] = await Promise.all([daftarDompet(db, p.id), daftarKategori(db, p.id)]);
  // Kategori yang sedang dipakai tetap muncul walau sudah disembunyikan
  const pilihan = kategori.filter((k) => k.arah === jenis && (!k.tersembunyi || k.id === e.kategoriId));

  return (
    <>
      <Link href="/" className="redup tautan">‹ Beranda</Link>
      <h1>{JENIS[jenis].ikon} Ubah {JENIS[jenis].label.toLowerCase()}</h1>
      <div className="kartu">
        <FormEntri
          jenis={jenis}
          awal={{ ...e, id: e.id }}
          dompet={dompet.map((d) => ({ id: d.id, nama: d.nama, jenis: d.jenis }))}
          kategori={pilihan.map((k) => ({ id: k.id, nama: k.nama, sifat: k.sifat, kode: k.kode }))}
        />
      </div>
      <TombolHapus id={e.id} />
    </>
  );
}
