"use client";

import { useState } from "react";

/** Kotak isian rupiah: otomatis diberi titik ribuan saat diketik. */
export function InputUang({ name, awal, placeholder, besar = true }: { name: string; awal?: number | null; placeholder?: string; besar?: boolean }) {
  const format = (s: string) => {
    const d = s.replace(/[^0-9]/g, "").replace(/^0+(?=\d)/, "");
    return d ? Number(d).toLocaleString("id-ID") : "";
  };
  const [nilai, setNilai] = useState(awal ? format(String(awal)) : "");
  return (
    <div style={{ position: "relative" }}>
      <span className="awalan-rp" aria-hidden>Rp</span>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        name={name}
        value={nilai}
        placeholder={placeholder ?? "0"}
        onChange={(e) => setNilai(format(e.target.value))}
        className={besar ? "uang-input" : undefined}
        style={{ paddingLeft: 46 }}
      />
    </div>
  );
}
