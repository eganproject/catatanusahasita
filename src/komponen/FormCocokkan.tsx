"use client";

import { useActionState } from "react";
import { cocokkanAksi, type Hasil } from "@/app/aksi";
import { InputUang } from "./InputUang";
import { rupiah } from "@/lib/uang";

export function FormCocokkan({ dompet, tanggal, kunci }: { dompet: { id: number; nama: string; saldo: number }[]; tanggal: string; kunci: string }) {
  const [hasil, aksi, sedang] = useActionState<Hasil, FormData>(cocokkanAksi, undefined);
  return (
    <form action={aksi}>
      {hasil?.galat ? <p className="galat" role="alert">{hasil.galat}</p> : null}
      {hasil?.pesan ? <p className="sukses" role="status">{hasil.pesan}</p> : null}
      <input type="hidden" name="tanggal" value={tanggal} />
      <input type="hidden" name="kunci" value={kunci} />
      {dompet.map((d) => (
        <label key={d.id} className="isian">
          {d.nama}
          <small>Di aplikasi: {rupiah(d.saldo)}. Kosongkan kalau sudah benar.</small>
          <InputUang name={`saldo_${d.id}`} besar={false} placeholder="Saldo sebenarnya" />
        </label>
      ))}
      <button className="tombol utama penuh" disabled={sedang}>{sedang ? "Menyimpan… 💭" : "Samakan saldo ⚖️"}</button>
    </form>
  );
}
