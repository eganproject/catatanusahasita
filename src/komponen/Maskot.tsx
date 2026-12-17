"use client";

import { useState } from "react";

export type Suasana = "senang" | "girang" | "sedih";

/** Gambar si Basreng: stik basreng imut berpita pink. Murni SVG, tanpa file gambar. */
export function GambarBasreng({ suasana = "senang", ukuran = 96 }: { suasana?: Suasana; ukuran?: number }) {
  return (
    <svg viewBox="0 0 120 140" width={ukuran} height={ukuran * (140 / 120)} aria-hidden focusable="false" className="basreng-svg">
      {/* bayangan */}
      <ellipse cx="60" cy="132" rx="30" ry="5" fill="#f3c6d3" />
      <g transform="rotate(-7 60 72)">
        {/* tangan */}
        <path d="M28 78 q-12 -4 -14 -16" stroke="#c9742a" strokeWidth="7" strokeLinecap="round" fill="none" className="tangan-kiri" />
        <path d="M92 78 q12 -4 14 -16" stroke="#c9742a" strokeWidth="7" strokeLinecap="round" fill="none" className="tangan-kanan" />
        {/* kaki */}
        <ellipse cx="47" cy="124" rx="9" ry="5" fill="#c9742a" />
        <ellipse cx="73" cy="124" rx="9" ry="5" fill="#c9742a" />
        {/* badan */}
        <rect x="27" y="22" width="66" height="102" rx="30" fill="#e8913a" />
        <rect x="32" y="26" width="56" height="92" rx="26" fill="#f6ad55" />
        <ellipse cx="46" cy="40" rx="9" ry="5" fill="#ffd49a" opacity=".8" />
        {/* serpihan cabai & remah renyah */}
        <circle cx="74" cy="42" r="2.2" fill="#c2410c" />
        <circle cx="40" cy="98" r="2" fill="#c2410c" />
        <circle cx="80" cy="102" r="2.4" fill="#c2410c" />
        <circle cx="66" cy="110" r="1.6" fill="#b45309" />
        <circle cx="52" cy="50" r="1.4" fill="#b45309" />
        {/* pipi merona */}
        <ellipse cx="41" cy="80" rx="7" ry="4.5" fill="#ff8fab" opacity=".75" />
        <ellipse cx="79" cy="80" rx="7" ry="4.5" fill="#ff8fab" opacity=".75" />
        {/* mata */}
        {suasana === "girang" ? (
          <g stroke="#3b1f2b" strokeWidth="3.5" strokeLinecap="round" fill="none">
            <path d="M42 68 q6 -8 12 0" />
            <path d="M66 68 q6 -8 12 0" />
          </g>
        ) : (
          <g className="mata">
            <ellipse cx="48" cy="67" rx="5.5" ry="7" fill="#3b1f2b" />
            <ellipse cx="72" cy="67" rx="5.5" ry="7" fill="#3b1f2b" />
            <circle cx="50" cy="64" r="2" fill="#fff" />
            <circle cx="74" cy="64" r="2" fill="#fff" />
            {suasana === "sedih" ? (
              <path d="M80 72 q3 6 0 9 q-3 -3 0 -9" fill="#7cc4ff" />
            ) : null}
          </g>
        )}
        {/* mulut */}
        {suasana === "girang" ? (
          <path d="M52 80 q8 12 16 0 z" fill="#3b1f2b" />
        ) : suasana === "sedih" ? (
          <path d="M53 85 q7 -6 14 0" stroke="#3b1f2b" strokeWidth="3" strokeLinecap="round" fill="none" />
        ) : (
          <path d="M53 80 q3.5 4 7 0 q3.5 4 7 0" stroke="#3b1f2b" strokeWidth="3" strokeLinecap="round" fill="none" />
        )}
        {/* pita pink */}
        <g transform="translate(60 22)">
          <path d="M0 0 L-16 -10 Q-20 0 -16 10 Z" fill="#ff6b9a" />
          <path d="M0 0 L16 -10 Q20 0 16 10 Z" fill="#ff6b9a" />
          <circle r="5" fill="#e0457b" />
        </g>
      </g>
    </svg>
  );
}

const CELOTEH = [
  "Aku basreng, bukan baso goreng… eh, sama ya? 🤭",
  "Catat dulu, rebahan kemudian 😌",
  "Pedasnya basreng kalah sama semangatmu 🔥",
  "Jangan lupa minum air putih ya. Aku aja udah kering 🥲",
  "Kamu kayak basreng: bikin nagih 💗",
  "Satu pesanan, dua pesanan, lama-lama jadi juragan 👑",
  "Capek? Sini, peluk virtual dulu 🫂",
  "Jangan colek aku terus, nanti remahnya jatuh 🙈",
  "Cuan itu kayak kerupuk: renyah kalau dijaga 💰",
  "Aku dibuat pakai cinta. Dan sedikit cabai 🌶️",
  "Kalau pesanan sepi, aku joget dulu biar rame 💃",
  "Hari ini udah senyum belum? Senyum dong 😚",
];

/** Si Basreng yang bisa diajak main: tekan untuk dengar celotehnya. */
export function Maskot({ ukuran = 96, sapaan, samping = false }: { ukuran?: number; sapaan?: string; samping?: boolean }) {
  const [ke, setKe] = useState(-1);
  const [goyang, setGoyang] = useState(0);
  const teks = ke < 0 ? sapaan : CELOTEH[ke % CELOTEH.length];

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
      {teks ? <p className="gelembung" aria-live="polite" key={`t${ke}`}>{teks}</p> : null}
      <button type="button" className="maskot-tombol" onClick={colek} aria-label="Colek si Basreng">
        <span key={goyang} className={goyang ? "loncat" : "napas"}>
          <GambarBasreng suasana={goyang ? "girang" : "senang"} ukuran={ukuran} />
        </span>
        {goyang ? <span key={`h${goyang}`} className="hati-terbang" aria-hidden>💗</span> : null}
      </button>
    </div>
  );
}
