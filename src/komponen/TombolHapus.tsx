"use client";

import { hapusEntriAksi } from "@/app/aksi";

export function TombolHapus({ id }: { id: number }) {
  return (
    <form action={hapusEntriAksi} onSubmit={(e) => { if (!confirm("Yakin mau hapus catatan ini? 🥺")) e.preventDefault(); }}>
      <input type="hidden" name="id" value={id} />
      <button className="tombol bahaya penuh">🗑️ Hapus catatan ini</button>
    </form>
  );
}
