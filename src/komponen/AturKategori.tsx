"use client";

import { useActionState } from "react";
import { kategoriAksi, type Hasil } from "@/app/aksi";
import { KET_SIFAT, type Sifat } from "@/lib/jenis";

type K = { id: number; nama: string; sifat: string; tersembunyi: boolean };

function Baris({ k }: { k: K }) {
  const [hasil, aksi, sedang] = useActionState<Hasil, FormData>(kategoriAksi, undefined);
  const terkunci = k.sifat !== "usaha";
  return (
    <div className="kartu" style={{ padding: 12, marginBottom: 8, opacity: k.tersembunyi ? 0.6 : 1 }}>
      {hasil?.galat ? <p className="galat" role="alert">{hasil.galat}</p> : null}
      {terkunci ? (
        <>
          <b>🔒 {k.nama}</b>
          <div className="redup">{KET_SIFAT[k.sifat as Sifat]} Kategori bawaan, tidak bisa diubah.</div>
        </>
      ) : (
        <form action={aksi}>
          <input type="hidden" name="id" value={k.id} />
          <label className="isian" style={{ marginBottom: 8 }}>
            <span className="redup">{k.tersembunyi ? "Disembunyikan" : "Tampil di form"}</span>
            <input type="text" name="nama" defaultValue={k.nama} maxLength={40} required />
          </label>
          <div className="grid3">
            <button className="tombol kecil" name="aksi" value="ganti" disabled={sedang}>Simpan nama</button>
            <button className="tombol kecil" name="aksi" value={k.tersembunyi ? "tampilkan" : "sembunyikan"} disabled={sedang} formNoValidate>
              {k.tersembunyi ? "Tampilkan" : "Sembunyikan"}
            </button>
            <button className="tombol kecil bahaya" name="aksi" value="hapus" disabled={sedang} formNoValidate>Hapus</button>
          </div>
        </form>
      )}
    </div>
  );
}

function Tambah({ arah }: { arah: "masuk" | "keluar" }) {
  const [hasil, aksi, sedang] = useActionState<Hasil, FormData>(kategoriAksi, undefined);
  return (
    <form action={aksi} className="kartu" style={{ padding: 12 }}>
      {hasil?.galat ? <p className="galat" role="alert">{hasil.galat}</p> : null}
      {hasil?.pesan ? <p className="sukses" role="status">{hasil.pesan}</p> : null}
      <input type="hidden" name="aksi" value="tambah" />
      <input type="hidden" name="arah" value={arah} />
      <label className="isian">Tambah kategori {arah === "masuk" ? "uang masuk" : "uang keluar"}
        <small>Dihitung ke laba usaha. {arah === "masuk" ? "Contoh: Jual langsung, Titip jual." : "Contoh: Gaji karyawan, Sewa tempat."}</small>
        <input type="text" name="nama" maxLength={40} required />
      </label>
      <button className="tombol penuh" disabled={sedang}>{sedang ? "Menyimpan… 💭" : "＋ Tambah"}</button>
    </form>
  );
}

export function AturKategori({ arah, daftar }: { arah: "masuk" | "keluar"; daftar: K[] }) {
  return (
    <>
      {daftar.map((k) => <Baris key={`${k.id}-${k.nama}-${k.tersembunyi}`} k={k} />)}
      <Tambah arah={arah} />
    </>
  );
}
