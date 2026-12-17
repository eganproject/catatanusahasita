"use client";

import Link from "next/link";
import { useActionState } from "react";
import { simpanEntriAksi, type Hasil } from "@/app/aksi";
import { InputUang } from "./InputUang";
import { JENIS, KET_SIFAT, type JenisPilihan, type Sifat } from "@/lib/jenis";

type DompetPilihan = { id: number; nama: string; jenis: string };
type KategoriPilihan = { id: number; nama: string; sifat: string; kode: string | null };

export type NilaiAwal = {
  id?: number;
  tanggal: string;
  jumlah?: number;
  biaya?: number;
  bungkus?: number | null;
  dompetId?: number | null;
  dompetTujuanId?: number | null;
  kategoriId?: number | null;
  keterangan?: string;
};

/** Teks bantuan tiap dompet, supaya jelas uangnya ada di mana. */
const KET_DOMPET: Record<string, { masuk: string; keluar: string }> = {
  tunai: { masuk: "Dibayar tunai", keluar: "Uang di laci atau dompet" },
  rekening: { masuk: "Transfer ke bank atau e-wallet", keluar: "Bayar lewat bank atau e-wallet" },
  tiktok: { masuk: "Dana pesanan selesai di Seller Center (sudah dipotong biaya TikTok)", keluar: "Dipotong dari saldo Seller Center, misalnya iklan" },
};

export function FormEntri({ jenis, awal, dompet, kategori, kunci }: {
  jenis: JenisPilihan;
  awal: NilaiAwal;
  dompet: DompetPilihan[];
  kategori: KategoriPilihan[];
  kunci?: string;
}) {
  const [hasil, aksi, sedang] = useActionState<Hasil, FormData>(simpanEntriAksi, undefined);
  const cari = (j: string) => dompet.find((d) => d.jenis === j)?.id;
  const kategoriAwal = awal.kategoriId ?? kategori.find((k) => k.sifat === "usaha")?.id;

  const pilihKategori = (judul: string) => (
    <fieldset>
      <legend>{judul} <Link href="/pengaturan" className="redup tautan" style={{ fontWeight: 400, fontSize: "0.85rem" }}>Atur kategori</Link></legend>
      <div className="pilihan">
        {kategori.map((k) => (
          <label key={k.id}>
            <input type="radio" name="kategoriId" value={k.id} defaultChecked={kategoriAwal === k.id} required />
            <span>{k.nama}{k.sifat !== "usaha" ? <small className="redup" style={{ display: "block" }}>{KET_SIFAT[k.sifat as Sifat]}</small> : null}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );

  const pilihDompet = (nama: string, judul: string, bawaan: number | undefined, arah: "masuk" | "keluar" | null) => (
    <fieldset>
      <legend>{judul}</legend>
      <div className="pilihan">
        {dompet.map((d) => (
          <label key={d.id}>
            <input type="radio" name={nama} value={d.id} defaultChecked={bawaan === d.id} required />
            <span>{d.nama}{arah && KET_DOMPET[d.jenis] ? <small className="redup" style={{ display: "block" }}>{KET_DOMPET[d.jenis][arah]}</small> : null}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );

  const keterangan = (contoh: string) => (
    <label className="isian">Keterangan <small>Boleh dikosongkan. {contoh}</small>
      <input type="text" name="keterangan" defaultValue={awal.keterangan} maxLength={300} />
    </label>
  );

  return (
    <form action={aksi}>
      <input type="hidden" name="jenis" value={jenis} />
      {awal.id ? <input type="hidden" name="id" value={awal.id} /> : null}
      {kunci ? <input type="hidden" name="kunci" value={kunci} /> : null}
      {hasil?.galat ? <p className="galat" role="alert">{hasil.galat}</p> : null}

      {jenis === "masuk" && (
        <>
          <label className="isian">Jumlah uang masuk<InputUang name="jumlah" awal={awal.jumlah} /></label>
          {pilihDompet("dompetId", "Masuk ke", awal.dompetId ?? cari("tiktok"), "masuk")}
          {pilihKategori("Dari")}
          <label className="isian">Jumlah barang terjual (pcs) <small>Boleh dikosongkan. Hanya untuk info di laporan.</small>
            <input type="text" inputMode="numeric" name="bungkus" defaultValue={awal.bungkus ?? ""} />
          </label>
          {keterangan("Contoh: dana 5 pesanan, atau jual langsung ke tetangga.")}
        </>
      )}

      {jenis === "keluar" && (
        <>
          <label className="isian">Jumlah uang keluar<InputUang name="jumlah" awal={awal.jumlah} /></label>
          {pilihKategori("Untuk apa")}
          {pilihDompet("dompetId", "Diambil dari", awal.dompetId ?? cari("tunai"), "keluar")}
          {keterangan("Contoh: belanja di pasar, beli lakban.")}
        </>
      )}

      {jenis === "pindah" && (
        <>
          <p className="redup" style={{ marginTop: 0 }}>Uang cuma pindah tempat, jadi total uangmu tetap sama. Hanya biaya (kalau ada) yang dihitung pengeluaran.</p>
          <label className="isian">Jumlah yang dipindah<InputUang name="jumlah" awal={awal.jumlah} /></label>
          {pilihDompet("dompetId", "Dari", awal.dompetId ?? cari("tiktok"), null)}
          {pilihDompet("dompetTujuanId", "Ke", awal.dompetTujuanId ?? cari("rekening"), null)}
          <label className="isian">Biaya <small>Kalau ada, misalnya biaya tarik atau biaya transfer.</small>
            <InputUang name="biaya" awal={awal.biaya} besar={false} />
          </label>
          {keterangan("Contoh: tarik saldo TikTok.")}
        </>
      )}

      <label className="isian">Tanggal<input type="date" name="tanggal" defaultValue={awal.tanggal} required /></label>

      <button className="tombol utama penuh" disabled={sedang}>{sedang ? "Menyimpan… 💭" : `Simpan ${JENIS[jenis].label.toLowerCase()} 💗`}</button>
    </form>
  );
}
