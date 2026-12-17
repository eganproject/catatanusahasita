/**
 * Uji asap lewat HTTP terhadap aplikasi yang sedang jalan (tanpa browser, tanpa JavaScript):
 * masuk → catat pesanan → catat resi → dana TikTok → tarik dana → pengeluaran → laporan & unduh CSV.
 * Pakai database kosong / akun uji, karena data benar-benar disimpan.
 *
 * Contoh: ALAMAT=http://127.0.0.1:3000 EMAIL=demo@contoh.test SANDI=... node tests/asap/uji-asap.mjs
 */
const ALAMAT = process.env.ALAMAT ?? "http://127.0.0.1:3000";
const { EMAIL, SANDI } = process.env;
if (!EMAIL || !SANDI) throw new Error("Isi EMAIL dan SANDI akun uji");

let kue = "";
async function minta(path, opsi = {}) {
  const r = await fetch(ALAMAT + path, { redirect: "manual", ...opsi, headers: { cookie: kue, origin: ALAMAT, ...(opsi.headers ?? {}) } });
  const set = r.headers.getSetCookie?.() ?? [];
  for (const c of set) {
    const [pasangan] = c.split(";");
    const [nama] = pasangan.split("=");
    kue = [...kue.split("; ").filter((x) => x && !x.startsWith(nama + "=")), pasangan].join("; ");
  }
  return r;
}
const dekode = (s) => s.replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

/** Ambil form pertama di halaman (isian tersembunyi Next ikut), isi, lalu kirim seperti browser tanpa JS. */
async function kirimForm(path, isian, nomorForm = 0) {
  const html = await (await minta(path)).text();
  const forms = [...html.matchAll(/<form[\s\S]*?<\/form>/g)].map((m) => m[0]);
  const form = forms[nomorForm];
  if (!form) throw new Error(`Form tidak ada di ${path}`);
  const fd = new FormData();
  for (const m of form.matchAll(/<input[^>]*type="hidden"[^>]*>/g)) {
    const nama = /name="([^"]*)"/.exec(m[0])?.[1];
    const nilai = /value="([^"]*)"/.exec(m[0])?.[1] ?? "";
    if (nama) fd.append(nama, dekode(nilai));
  }
  for (const [k, v] of Object.entries(isian)) { fd.delete(k); fd.append(k, v); }
  return minta(path, { method: "POST", body: fd });
}
function pastikan(syarat, pesan) {
  if (!syarat) throw new Error("GAGAL: " + pesan);
  console.log("✔ " + pesan);
}

const tanggal = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());

pastikan((await minta("/")).headers.get("location")?.endsWith("/masuk"), "belum masuk diarahkan ke halaman Masuk");
const salah = await kirimForm("/masuk", { email: EMAIL, sandi: "salah-sandi" });
pastikan((await salah.text()).includes("salah"), "sandi salah ditolak");
const r = await kirimForm("/masuk", { email: EMAIL, sandi: SANDI });
pastikan(r.status === 303 && kue.includes("sesi="), "berhasil masuk");

const html = async (p) => (await (await minta(p)).text()).replace(/<!-- -->/g, "");
const dompet = (h, nama) => new RegExp(`name="dompetId"[^>]*value="(\\d+)"[^>]*/?>\\s*(?:<!-- -->)?\\s*${nama}`).exec(h)?.[1];
const formPengeluaran = await html("/catat?jenis=pengeluaran");
const idTunai = dompet(formPengeluaran, "Tunai");
const idRek = dompet(formPengeluaran, "Rekening");
pastikan(idTunai && idRek, "pilihan dompet tampil");

const simpan = async (jenis, isian) => {
  const res = await kirimForm(`/catat?jenis=${jenis}`, { tanggal, ...isian });
  pastikan(res.status === 303 && (res.headers.get("location") ?? "").includes(`tersimpan=${jenis}`), `catat ${jenis}`);
};
await simpan("penjualan", { jumlah: "30.000", bungkus: "2", dompetId: "", keterangan: "Uji asap pesanan" });
const beranda1 = await html("/");
pastikan(beranda1.includes("pesanan belum dikirim"), "pesanan muncul di daftar belum dikirim");
const idPesanan = /\/catat\?jenis=kirim&amp;pesanan=(\d+)/.exec(beranda1)?.[1];
await simpan("kirim", { pesananId: idPesanan, kurir: "J&T", resi: "UJIASAP001" });
await simpan("dana_tiktok", { jumlah: "27.000" });
await simpan("tarik_dana", { jumlah: "27.000", biaya: "1.000", dompetTujuanId: idRek });
await simpan("pengeluaran", { jumlah: "5.000", dompetId: idTunai, keterangan: "Plastik" });

const beranda = await html("/");
pastikan(beranda.includes("Dikirim · J&amp;T UJIASAP001"), "pesanan tersambung dengan resinya di jurnal");
const lap = await html("/laporan?rentang=hari");
pastikan(lap.includes("UJIASAP001"), "resi tampil di laporan");
const csv = await (await minta("/laporan/unduh?rentang=hari")).text();
pastikan(csv.includes("Laba kasar;") && csv.includes("UJIASAP001"), "unduh CSV berisi ringkasan dan resi");
const keluarTanpaMasuk = await fetch(ALAMAT + "/laporan/unduh", { redirect: "manual" });
pastikan(keluarTanpaMasuk.status === 401, "unduh laporan tanpa masuk ditolak");
console.log("Semua uji asap lulus.");
