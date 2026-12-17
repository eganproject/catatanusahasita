/** Buat teks CSV (pemisah titik koma agar langsung rapi dibuka di Excel versi Indonesia). */
export function keCsv(baris: (string | number | null | undefined)[][]): string {
  const sel = (v: string | number | null | undefined) => {
    let s = v == null ? "" : String(v);
    // Cegah rumus Excel berbahaya dari teks yang diketik pengguna
    if (/^[=+\-@\t\r]/.test(s) && typeof v === "string") s = "'" + s;
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  // BOM supaya Excel membaca huruf dengan benar
  return "\uFEFF" + baris.map((b) => b.map(sel).join(";")).join("\r\n") + "\r\n";
}
