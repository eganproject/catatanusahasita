"use client";

import { useEffect, useState } from "react";
import { GambarBasreng, type Suasana } from "./Maskot";

type Gaya = { judul: string; sub: string; taburan: string[]; suasana: Suasana; arah: "jatuh" | "naik" };

/** Reaksi si Basreng setelah menyimpan, sesuai jenis catatannya. */
const GAYA: Record<string, Gaya> = {
  penjualan: { judul: "Yeay, ada yang beli! 🛒", sub: "Si Basreng langsung joget kegirangan 💃", taburan: ["💗", "💖", "✨", "🛒", "💕"], suasana: "girang", arah: "naik" },
  dana_tiktok: { judul: "Cuan cair! 💰", sub: "Hujan duit~ pegang dompetnya erat-erat!", taburan: ["💰", "💸", "🪙", "💗"], suasana: "girang", arah: "jatuh" },
  kirim: { judul: "Paketnya berangkat! 📦", sub: "Hati-hati di jalan ya, paket kesayangan 👋", taburan: ["📦", "💌", "🚚", "💗"], suasana: "girang", arah: "naik" },
  tarik_dana: { judul: "Pindah kantong, aman! 🏦", sub: "Uangnya cuma pindah rumah kok 🏠", taburan: ["🏦", "💗", "✨"], suasana: "senang", arah: "naik" },
  pengeluaran: { judul: "Pengeluaran dicatat ✍️", sub: "Keluar demi cuan, aku izinin 😌", taburan: ["💸", "💗", "✨"], suasana: "senang", arah: "jatuh" },
  belanja_bahan: { judul: "Bahan siap! 🧺", sub: "Singkong & bumbu udah siap jadi temen-temenku 🌶️", taburan: ["🌶️", "🧄", "💗", "✨"], suasana: "girang", arah: "jatuh" },
  catatan: { judul: "Dicatat di hati 📝", sub: "…eh, maksudnya di aplikasi 🙈", taburan: ["💗", "💕", "📝"], suasana: "senang", arah: "naik" },
  terhapus: { judul: "Dadah, catatan 👋", sub: "Sudah dihapus. Jangan sedih, aku masih di sini 🥲", taburan: ["💧", "🤍"], suasana: "sedih", arah: "jatuh" },
};

export function Perayaan({ jenis }: { jenis: string | null }) {
  const [tampil, setTampil] = useState(false);
  useEffect(() => {
    if (!jenis || !GAYA[jenis]) return;
    setTampil(true);
    const t = setTimeout(() => setTampil(false), 3200);
    return () => clearTimeout(t);
  }, [jenis]);

  if (!tampil || !jenis) return null;
  const g = GAYA[jenis];
  const butir = Array.from({ length: 22 }, (_, i) => ({
    isi: g.taburan[i % g.taburan.length],
    kiri: (i * 37) % 100,
    tunda: ((i * 53) % 90) / 100,
    lama: 1.6 + ((i * 29) % 12) / 10,
    besar: 1.1 + ((i * 17) % 10) / 10,
  }));

  return (
    <div className="perayaan" onClick={() => setTampil(false)} aria-hidden>
      {butir.map((b, i) => (
        <span
          key={i}
          className={`butir ${g.arah}`}
          style={{ left: `${b.kiri}%`, animationDelay: `${b.tunda}s`, animationDuration: `${b.lama}s`, fontSize: `${b.besar}rem` }}
        >
          {b.isi}
        </span>
      ))}
      <div className="perayaan-kartu">
        <div className={g.suasana === "girang" ? "joget" : "loncat"}>
          <GambarBasreng suasana={g.suasana} ukuran={110} />
        </div>
        <b>{g.judul}</b>
        <span>{g.sub}</span>
        <small>Ketuk di mana saja untuk lanjut</small>
      </div>
    </div>
  );
}
