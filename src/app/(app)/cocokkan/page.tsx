import Link from "next/link";
import { ambilDb } from "@/lib/db";
import { wajibMasuk } from "@/lib/sesi";
import { saldoDompet } from "@/lib/layanan";
import { hariIni } from "@/lib/tanggal";
import { FormCocokkan } from "@/komponen/FormCocokkan";

export default async function Cocokkan() {
  const p = await wajibMasuk();
  const { daftar } = await saldoDompet(ambilDb(), p.id);
  return (
    <>
      <Link href="/" className="redup tautan">‹ Beranda</Link>
      <h1>⚖️ Cocokkan saldo</h1>
      <p className="redup">
        Hitung uang asli di tiap tempat (uang di laci, saldo rekening/e-wallet, saldo di TikTok Seller Center), lalu ketik di sini.
        Selisihnya dicatat sebagai penyesuaian. Pertama kali pakai aplikasi? Isi saldo awal lewat halaman ini.
      </p>
      <div className="kartu">
        <FormCocokkan dompet={daftar.map((d) => ({ id: d.id, nama: d.nama, saldo: d.saldo }))} tanggal={hariIni()} />
      </div>
    </>
  );
}
