const ZONA = () => process.env.ZONA_WAKTU || "Asia/Jakarta";

/** Tanggal hari ini (YYYY-MM-DD) di zona waktu toko. */
export function hariIni(sekarang: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONA(), year: "numeric", month: "2-digit", day: "2-digit" }).format(sekarang);
}

export function sahTanggal(s: string | null | undefined): s is string {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function geser(tgl: string, hari: number): string {
  const d = new Date(tgl + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + hari);
  return d.toISOString().slice(0, 10);
}

export function akhirBulan(bulan: string): string {
  const [y, m] = bulan.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
}

export type Rentang = { dari: string; sampai: string; label: string; kode: string };

/** Rentang laporan: hari, minggu (Senin–Minggu), bulan, atau pilih sendiri. */
export function hitungRentang(kode: string | undefined, dari?: string, sampai?: string, sekarang: Date = new Date()): Rentang {
  const hari = hariIni(sekarang);
  if (kode === "minggu") {
    const dow = new Date(hari + "T00:00:00Z").getUTCDay(); // 0 = Minggu
    const senin = geser(hari, dow === 0 ? -6 : 1 - dow);
    return { kode, dari: senin, sampai: geser(senin, 6), label: "Minggu ini" };
  }
  if (kode === "bulan") {
    const bulan = hari.slice(0, 7);
    return { kode, dari: `${bulan}-01`, sampai: akhirBulan(bulan), label: "Bulan ini" };
  }
  if (kode === "pilih" && sahTanggal(dari) && sahTanggal(sampai)) {
    const [a, b] = dari <= sampai ? [dari, sampai] : [sampai, dari];
    return { kode, dari: a, sampai: b, label: `${formatTanggal(a)} – ${formatTanggal(b)}` };
  }
  return { kode: "hari", dari: hari, sampai: hari, label: "Hari ini" };
}

export function formatTanggal(tgl: string, panjang = false): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "UTC",
    weekday: panjang ? "long" : undefined,
    day: "numeric",
    month: panjang ? "long" : "short",
    year: "numeric",
  }).format(new Date(tgl + "T00:00:00Z"));
}

export function formatBulan(bulan: string): string {
  return new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", month: "long", year: "numeric" }).format(new Date(bulan + "-01T00:00:00Z"));
}

export function geserBulan(bulan: string, n: number): string {
  const [y, m] = bulan.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}
