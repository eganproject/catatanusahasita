"use client";

import { useEffect, useState } from "react";
import { NAMA_SAYANG } from "@/lib/maskot";

export type Suasana = "senang" | "girang" | "sedih";

/** Gambar maskot: celengan babi imut berpita. Murni SVG, tanpa file gambar. */
export function GambarMaskot({ suasana = "senang", ukuran = 96 }: { suasana?: Suasana; ukuran?: number }) {
  return (
    <svg viewBox="0 0 120 120" width={ukuran} height={ukuran} aria-hidden focusable="false" className="celi-svg">
      {/* bayangan */}
      <ellipse cx="60" cy="113" rx="34" ry="5" fill="#f3c6d3" />
      {/* koin yang mau masuk */}
      <g className="koin">
        <circle cx="60" cy="10" r="8" fill="#ffd166" stroke="#e0a72e" strokeWidth="2" />
        <path d="M57 10 h6" stroke="#c98a12" strokeWidth="2" strokeLinecap="round" />
      </g>
      {/* kaki */}
      <rect x="30" y="92" width="13" height="17" rx="6" fill="#f48fb1" />
      <rect x="77" y="92" width="13" height="17" rx="6" fill="#f48fb1" />
      {/* ekor keriting */}
      <path d="M103 66 q10 -2 7 -10 q-3 -6 -8 0" stroke="#f48fb1" strokeWidth="4" strokeLinecap="round" fill="none" className="ekor" />
      {/* tangan */}
      <path d="M18 70 q-10 -4 -10 -16" stroke="#f48fb1" strokeWidth="7" strokeLinecap="round" fill="none" className="tangan-kiri" />
      <path d="M102 76 q10 -4 12 -16" stroke="#f48fb1" strokeWidth="7" strokeLinecap="round" fill="none" className="tangan-kanan" />
      {/* telinga */}
      <path d="M30 34 L26 14 L46 26 Z" fill="#f48fb1" />
      <path d="M90 34 L94 14 L74 26 Z" fill="#f48fb1" />
      <path d="M32 30 L30 20 L40 26 Z" fill="#ffc2d6" />
      <path d="M88 30 L90 20 L80 26 Z" fill="#ffc2d6" />
      {/* badan */}
      <ellipse cx="60" cy="66" rx="46" ry="42" fill="#ffadc8" />
      <ellipse cx="60" cy="68" rx="40" ry="36" fill="#ffbfd4" />
      <ellipse cx="40" cy="44" rx="10" ry="6" fill="#ffe3ec" opacity=".9" />
      {/* celah koin */}
      <rect x="50" y="27" width="20" height="5" rx="2.5" fill="#d9608a" />
      {/* hati kecil di perut */}
      <path d="M60 98 c-3 -4 -9 -2 -8 2 c1 3 8 7 8 7 s7 -4 8 -7 c1 -4 -5 -6 -8 -2z" fill="#ff6b9a" />
      {/* pipi merona */}
      <ellipse cx="32" cy="72" rx="7" ry="4.5" fill="#ff7aa2" opacity=".55" />
      <ellipse cx="88" cy="72" rx="7" ry="4.5" fill="#ff7aa2" opacity=".55" />
      {/* mata */}
      {suasana === "girang" ? (
        <g stroke="#3b1f2b" strokeWidth="3.5" strokeLinecap="round" fill="none">
          <path d="M34 58 q6 -8 12 0" />
          <path d="M74 58 q6 -8 12 0" />
        </g>
      ) : (
        <g className="mata">
          <ellipse cx="40" cy="57" rx="5.5" ry="7" fill="#3b1f2b" />
          <ellipse cx="80" cy="57" rx="5.5" ry="7" fill="#3b1f2b" />
          <circle cx="42" cy="54" r="2" fill="#fff" />
          <circle cx="82" cy="54" r="2" fill="#fff" />
          {suasana === "sedih" ? <path d="M86 62 q3 6 0 9 q-3 -3 0 -9" fill="#7cc4ff" /> : null}
        </g>
      )}
      {/* moncong */}
      <ellipse cx="60" cy="72" rx="14" ry="10" fill="#f48fb1" />
      <ellipse cx="55" cy="72" rx="2.6" ry="3.6" fill="#c2456f" />
      <ellipse cx="65" cy="72" rx="2.6" ry="3.6" fill="#c2456f" />
      {/* mulut */}
      {suasana === "girang" ? (
        <path d="M53 85 q7 9 14 0 z" fill="#3b1f2b" />
      ) : suasana === "sedih" ? (
        <path d="M54 89 q6 -5 12 0" stroke="#3b1f2b" strokeWidth="3" strokeLinecap="round" fill="none" />
      ) : (
        <path d="M54 85 q3 4 6 0 q3 4 6 0" stroke="#3b1f2b" strokeWidth="3" strokeLinecap="round" fill="none" />
      )}
      {/* pita */}
      <g transform="translate(84 22) rotate(20)">
        <path d="M0 0 L-12 -8 Q-15 0 -12 8 Z" fill="#e0457b" />
        <path d="M0 0 L12 -8 Q15 0 12 8 Z" fill="#e0457b" />
        <circle r="4" fill="#a8204f" />
      </g>
    </svg>
  );
}

const CELOTEH = [
  `Hai ${NAMA_SAYANG}! Aku celengan paling imut se-Indonesia 🐷`,
  `${NAMA_SAYANG} semangat ya, aku selalu dukung kamu 💗`,
  "Catat dulu, rebahan kemudian 😌",
  "Semangatmu bikin perutku penuh koin 🪙",
  "Jangan lupa minum air putih ya 💧",
  "Satu pesanan, dua pesanan, lama-lama jadi juragan 👑",
  "Capek? Sini, peluk virtual dulu 🫂",
  "Jangan colek aku terus, nanti koinnya jatuh 🙈",
  "Oink! Itu artinya 'aku sayang kamu' 💗",
  "Aku diisi koin, kamu diisi semangat ya 💪",
  "Kalau pesanan sepi, aku joget dulu biar rame 💃",
  "Hari ini udah senyum belum? Senyum dong 😚",
  "Cuan kecil juga cuan. Aku bangga sama kamu 🥹",
]

/**
 * Maskot yang bisa diajak main: tekan untuk dengar celotehnya.
 * Kalau `bergulir` diisi, gelembungnya berganti sendiri tiap `jeda` milidetik.
 */
export function Maskot({ ukuran = 96, sapaan, samping = false, bergulir, jeda = 6000 }: { ukuran?: number; sapaan?: string; samping?: boolean; bergulir?: string[]; jeda?: number }) {
  const [ke, setKe] = useState(-1);
  const [gulir, setGulir] = useState(0);
  const [goyang, setGoyang] = useState(0);
  const teks = ke >= 0 ? CELOTEH[ke % CELOTEH.length] : bergulir?.length ? bergulir[gulir % bergulir.length] : sapaan;

  useEffect(() => {
    if (!bergulir?.length) return;
    // Setelah dicolek, celotehnya dibiarkan sebentar, lalu lanjut bergulir
    const t = setInterval(() => {
      setKe(-1);
      setGulir((g) => g + 1);
    }, jeda);
    return () => clearInterval(t);
  }, [bergulir, jeda, goyang]);

  function colek() {
    // Urutan acak tapi tidak mengulang celoteh yang sama dua kali berturut-turut
    setKe((k) => {
      let n = Math.floor(Math.random() * CELOTEH.length);
      if (n === k % CELOTEH.length) n = (n + 1) % CELOTEH.length;
      return n;
    });
    setGoyang((g) => g + 1);
  }

  return (
    <div className={samping ? "maskot samping" : "maskot"}>
      {teks ? <p className="gelembung" aria-live={ke >= 0 ? "polite" : "off"} key={`t${ke}-${gulir}`}>{teks}</p> : null}
      <button type="button" className="maskot-tombol" onClick={colek} aria-label="Colek si celengan">
        <span key={goyang} className={goyang ? "loncat" : "napas"}>
          <GambarMaskot suasana={goyang ? "girang" : "senang"} ukuran={ukuran} />
        </span>
        {goyang ? <span key={`h${goyang}`} className="hati-terbang" aria-hidden>💗</span> : null}
      </button>
    </div>
  );
}
