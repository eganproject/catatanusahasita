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

const KATA_MANIS = [
  "Semangat jualan hari ini, kamu hebat! 💗",
  "Satu catatan kecil, satu langkah jadi juragan 👑",
  "Basreng renyah, hati senang, cuan datang 🌶️",
  "Pelan-pelan aja, yang penting dicatat 😚",
  "Kamu udah keren banget sampai sejauh ini 💕",
  "Jangan lupa makan dulu ya sebelum ngitung duit 🍚",
  "Hari ini pasti ada kabar manis 🍬",
];

/** Kata manis yang berganti tiap hari (sama sepanjang hari supaya tidak bikin bingung). */
export function kataManis(tanggal: string): string {
  let n = 0;
  for (const c of tanggal) n = (n * 31 + c.charCodeAt(0)) % 9973;
  return KATA_MANIS[n % KATA_MANIS.length];
}

export function komentarHariIni(r: { uangMasuk: number; uangKeluar: number; labaKasar: number }): string {
  if (!r.uangMasuk && !r.uangKeluar) return "Belum ada uang gerak hari ini. Santai dulu, nanti kita catat bareng ☕";
  if (r.labaKasar > 0) return "Hari ini cuan! Bangga deh sama kamu 💗";
  if (r.labaKasar === 0) return "Impas hari ini. Seimbang kayak hati yang tenang 😌";
  return "Lagi modal dulu, besok cuan lagi. Semangat! 💪";
}
