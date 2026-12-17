/** Ubah teks seperti "Rp 15.000" atau "15000" jadi angka rupiah. Kosong → null. */
export function bacaRupiah(teks: string | null | undefined): number | null {
  if (teks == null) return null;
  const bersih = String(teks).replace(/[^0-9]/g, "");
  if (bersih === "") return null;
  const n = Number(bersih);
  return Number.isSafeInteger(n) ? n : null;
}

export function rupiah(n: number): string {
  const tanda = n < 0 ? "-" : "";
  return `${tanda}Rp${Math.abs(Math.round(n)).toLocaleString("id-ID")}`;
}
