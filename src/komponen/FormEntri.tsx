"use client";

import { useActionState } from "react";
import { simpanEntriAksi, type Hasil } from "@/app/aksi";
import { InputUang } from "./InputUang";
import { JENIS, KURIR, type JenisEntri } from "@/lib/jenis";

type DompetPilihan = { id: number; nama: string; jenis: string };
type PesananPilihan = { id: number; label: string };

export type NilaiAwal = {
  id?: number;
  tanggal: string;
  jumlah?: number;
  biaya?: number;
  bungkus?: number | null;
  dompetId?: number | null;
  dompetTujuanId?: number | null;
  pesananId?: number | null;
  resi?: string | null;
  kurir?: string | null;
  keterangan?: string;
};

export function FormEntri({ jenis, awal, dompet, pesanan }: { jenis: JenisEntri; awal: NilaiAwal; dompet: DompetPilihan[]; pesanan: PesananPilihan[] }) {
  const [hasil, aksi, sedang] = useActionState<Hasil, FormData>(simpanEntriAksi, undefined);
  const bukanTiktok = dompet.filter((d) => d.jenis !== "tiktok");
  const cari = (j: string) => dompet.find((d) => d.jenis === j)?.id;

  return (
    <form action={aksi}>
      <input type="hidden" name="jenis" value={jenis} />
      {awal.id ? <input type="hidden" name="id" value={awal.id} /> : null}
      {hasil?.galat ? <p className="galat" role="alert">{hasil.galat}</p> : null}

      {jenis === "penjualan" && (
        <>
          <label className="isian">Total harga pesanan<InputUang name="jumlah" awal={awal.jumlah} /></label>
          <label className="isian">Jumlah bungkus <small>Boleh dikosongkan</small>
            <input type="text" inputMode="numeric" name="bungkus" defaultValue={awal.bungkus ?? ""} />
          </label>
          <fieldset>
            <legend>Dibayar lewat</legend>
            <div className="pilihan">
              <label><input type="radio" name="dompetId" value="" defaultChecked={!awal.dompetId} /> TikTok (uangnya cair nanti)</label>
              {bukanTiktok.map((d) => (
                <label key={d.id}><input type="radio" name="dompetId" value={d.id} defaultChecked={awal.dompetId === d.id} /> {d.nama} (sudah dibayar)</label>
              ))}
            </div>
          </fieldset>
          <label className="isian">Keterangan <small>Contoh: Basreng pedas 2 bungkus, a.n. Rina</small>
            <input type="text" name="keterangan" defaultValue={awal.keterangan} maxLength={300} />
          </label>
        </>
      )}

      {jenis === "kirim" && (
        <>
          <label className="isian">Untuk pesanan
            <select name="pesananId" defaultValue={awal.pesananId ?? ""}>
              <option value="">Tanpa pesanan</option>
              {pesanan.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
          </label>
          <label className="isian">Kurir
            <input type="text" name="kurir" list="daftar-kurir" defaultValue={awal.kurir ?? ""} placeholder="J&T, JNE, SPX…" />
            <datalist id="daftar-kurir">{KURIR.map((k) => <option key={k} value={k} />)}</datalist>
          </label>
          <label className="isian">Nomor resi <small>Ketik atau tempel dari TikTok Seller Center</small>
            <input type="text" name="resi" defaultValue={awal.resi ?? ""} autoComplete="off" autoCapitalize="characters" required />
          </label>
          <label className="isian">Keterangan <small>Boleh dikosongkan</small>
            <input type="text" name="keterangan" defaultValue={awal.keterangan} maxLength={300} />
          </label>
        </>
      )}

      {jenis === "dana_tiktok" && (
        <>
          <label className="isian">Dana yang cair <small>Lihat di Seller Center: angka yang sudah dipotong biaya TikTok. Masuk ke Saldo TikTok.</small>
            <InputUang name="jumlah" awal={awal.jumlah} />
          </label>
          <label className="isian">Keterangan <small>Boleh dikosongkan</small>
            <input type="text" name="keterangan" defaultValue={awal.keterangan} maxLength={300} />
          </label>
        </>
      )}

      {jenis === "tarik_dana" && (
        <>
          <label className="isian">Dana yang ditarik dari Saldo TikTok<InputUang name="jumlah" awal={awal.jumlah} /></label>
          <label className="isian">Biaya tarik <small>Kalau ada. Dicatat sebagai pengeluaran.</small>
            <InputUang name="biaya" awal={awal.biaya} besar={false} />
          </label>
          <fieldset>
            <legend>Masuk ke</legend>
            <div className="pilihan">
              {bukanTiktok.map((d) => (
                <label key={d.id}><input type="radio" name="dompetTujuanId" value={d.id} defaultChecked={(awal.dompetTujuanId ?? cari("rekening")) === d.id} /> {d.nama}</label>
              ))}
            </div>
          </fieldset>
          <label className="isian">Keterangan <small>Boleh dikosongkan</small>
            <input type="text" name="keterangan" defaultValue={awal.keterangan} maxLength={300} />
          </label>
        </>
      )}

      {(jenis === "pengeluaran" || jenis === "belanja_bahan") && (
        <>
          <label className="isian">Jumlah uang<InputUang name="jumlah" awal={awal.jumlah} /></label>
          <fieldset>
            <legend>Diambil dari</legend>
            <div className="pilihan">
              {dompet.map((d) => (
                <label key={d.id}><input type="radio" name="dompetId" value={d.id} defaultChecked={(awal.dompetId ?? cari("tunai")) === d.id} /> {d.nama}</label>
              ))}
            </div>
          </fieldset>
          <label className="isian">Untuk apa
            <small>{jenis === "belanja_bahan" ? "Contoh: Singkong 5 kg, bumbu balado" : "Contoh: Plastik klip, ongkir, iklan TikTok"}</small>
            <input type="text" name="keterangan" defaultValue={awal.keterangan} maxLength={300} />
          </label>
        </>
      )}

      {jenis === "catatan" && (
        <label className="isian">Catatan
          <textarea name="keterangan" defaultValue={awal.keterangan} maxLength={300} required />
        </label>
      )}

      <label className="isian">Tanggal<input type="date" name="tanggal" defaultValue={awal.tanggal} required /></label>

      <button className="tombol utama penuh" disabled={sedang}>{sedang ? "Menyimpan… 💭" : `Simpan ${JENIS[jenis].label.toLowerCase()} 💗`}</button>
    </form>
  );
}
