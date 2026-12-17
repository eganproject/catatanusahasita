"use client";

export function TombolCetak() {
  return <button type="button" className="tombol" onClick={() => window.print()}>🖨️ Cetak / PDF</button>;
}
