import Link from "next/link";
import { randomUUID } from "node:crypto";
import { ambilDb } from "@/lib/db";
import { wajibMasuk } from "@/lib/sesi";
import { daftarDompet, daftarKategori } from "@/lib/layanan";
import { JENIS, JENIS_PILIHAN, adalahJenisPilihan } from "@/lib/jenis";
import { hariIni } from "@/lib/tanggal";
import { FormEntri } from "@/komponen/FormEntri";

export default async function Catat({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const jenis = sp.jenis && adalahJenisPilihan(sp.jenis) ? sp.jenis : null;

  if (!jenis) {
    return (
      <>
        <h1>Mau catat apa hari ini? ✍️</h1>
        <p className="redup" style={{ marginTop: -6 }}>Cuma tiga pilihan. Pilih satu, isi sedikit, beres 💗</p>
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
            <b>Samakan saldo</b>
            <span className="redup">Isi saldo awal, atau samakan dengan uang asli</span>
          </Link>
        </div>
        <p style={{ marginTop: 14 }}><Link href="/pengaturan" className="redup tautan">⚙️ Atur kategori uang masuk & keluar</Link></p>
      </>
    );
  }

  const p = await wajibMasuk();
  const db = ambilDb();
  const [dompet, kategori] = await Promise.all([daftarDompet(db, p.id), daftarKategori(db, p.id, false)]);

  return (
    <>
      <Link href="/catat" className="redup tautan">‹ Kembali</Link>
      <h1>{JENIS[jenis].ikon} {JENIS[jenis].label}</h1>
      <div className="kartu">
        <FormEntri
          jenis={jenis}
          kunci={randomUUID()}
          awal={{ tanggal: hariIni() }}
          dompet={dompet.map((d) => ({ id: d.id, nama: d.nama, jenis: d.jenis }))}
          kategori={kategori.filter((k) => k.arah === jenis).map((k) => ({ id: k.id, nama: k.nama, sifat: k.sifat, kode: k.kode }))}
        />
      </div>
    </>
  );
}
