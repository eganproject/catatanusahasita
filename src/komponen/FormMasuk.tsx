"use client";

import { useActionState } from "react";
import { masuk, type Hasil } from "@/app/aksi";

export function FormMasuk() {
  const [hasil, aksi, sedang] = useActionState<Hasil, FormData>(masuk, undefined);
  return (
    <form action={aksi}>
      {hasil?.galat ? <p className="galat" role="alert">{hasil.galat}</p> : null}
      <label className="isian">Email<input type="email" name="email" autoComplete="username" required /></label>
      <label className="isian">Kata sandi<input type="password" name="sandi" autoComplete="current-password" required /></label>
      <button className="tombol utama penuh" disabled={sedang}>{sedang ? "Sebentar ya…" : "Masuk 💗"}</button>
    </form>
  );
}
