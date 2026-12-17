import Link from "next/link";
import { ambilDb } from "@/lib/db";
import { wajibMasuk } from "@/lib/sesi";
import { daftarKategori } from "@/lib/layanan";
import { AturKategori } from "@/komponen/AturKategori";

export default async function Pengaturan() {
  const p = await wajibMasuk();
  const kategori = await daftarKategori(ambilDb(), p.id);
  const ambil = (arah: string) => kategori.filter((k) => k.arah === arah).map((k) => ({ id: k.id, nama: k.nama, sifat: k.sifat, tersembunyi: k.tersembunyi }));

  return (
    <>
      <Link href="/catat" className="redup tautan">‹ Catat</Link>
      <h1>⚙️ Atur kategori</h1>
      <p className="redup">
        Kategori dipakai saat mencatat uang masuk dan uang keluar, dan jadi rincian di laporan.
        Ganti nama atau tambah sesuai usahamu. Kategori yang sudah dipakai tidak bisa dihapus, tapi bisa disembunyikan.
      </p>
      <h2>💰 Uang masuk</h2>
      <AturKategori arah="masuk" daftar={ambil("masuk")} />
      <h2 style={{ marginTop: 22 }}>💸 Uang keluar</h2>
      <AturKategori arah="keluar" daftar={ambil("keluar")} />
    </>
  );
}
