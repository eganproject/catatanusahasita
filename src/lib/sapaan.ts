/** Teks ramah untuk tampilan. Tidak menyentuh angka apa pun. */

export function jamSekarang(sekarang: Date = new Date()): number {
  const zona = process.env.ZONA_WAKTU || "Asia/Jakarta";
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: zona, hour: "2-digit", hourCycle: "h23" }).format(sekarang));
}

export function salamWaktu(jam: number): { salam: string; ikon: string } {
  if (jam >= 4 && jam < 11) return { salam: "Selamat pagi", ikon: "🌸" };
  if (jam >= 11 && jam < 15) return { salam: "Selamat siang", ikon: "☀️" };
  if (jam >= 15 && jam < 18) return { salam: "Selamat sore", ikon: "🌇" };
  return { salam: "Selamat malam", ikon: "🌙" };
}

/** Kata motivasi yang bergulir di Beranda. */
export const MOTIVASI = [
  "Semangat terus! Hari ini pasti lebih baik dari kemarin 💪",
  "Sedikit demi sedikit, asal konsisten, lama-lama jadi bukit ⛰️",
  "Kurangi mengeluh, perbanyak melangkah 👣",
  "Capek boleh, nyerah jangan 🔥",
  "Konsisten itu kunci. Catat hari ini, panen nanti 🌱",
  "Jadi 1% lebih baik setiap hari, itu sudah luar biasa ✨",
  "Mengeluh nggak bikin laku, usaha yang bikin laku 😉",
  "Pelan nggak apa-apa, yang penting terus jalan 🐢",
  "Hari sepi juga bagian dari perjalanan. Tetap semangat 🌈",
  "Syukuri yang ada, kejar yang lebih baik 🙏",
  "Orang hebat bukan yang nggak pernah capek, tapi yang nggak berhenti 💗",
  "Kamu lebih kuat dari yang kamu kira 💕",
];

/** Urutan motivasi untuk hari ini: mulai dari kalimat yang beda tiap hari. */
export function motivasiHariIni(tanggal: string): string[] {
  let n = 0;
  for (const c of tanggal) n = (n * 31 + c.charCodeAt(0)) % 9973;
  const awal = n % MOTIVASI.length;
  return [...MOTIVASI.slice(awal), ...MOTIVASI.slice(0, awal)];
}

export function komentarHariIni(r: { uangMasuk: number; uangKeluar: number; labaKasar: number }): string {
  if (!r.uangMasuk && !r.uangKeluar) return "Belum ada uang gerak hari ini. Santai dulu, nanti kita catat bareng ☕";
  if (r.labaKasar > 0) return "Hari ini cuan! Bangga deh sama kamu 💗";
  if (r.labaKasar === 0) return "Impas hari ini. Seimbang kayak hati yang tenang 😌";
  return "Lagi modal dulu, besok cuan lagi. Semangat! 💪";
}
