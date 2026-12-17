/**
 * Uji asap lewat HTTP terhadap aplikasi yang sedang jalan (tanpa browser, tanpa JavaScript):
 * masuk → samakan saldo → uang masuk → pindah uang → uang keluar (bahan & prive) → simpan dobel → laporan & unduh CSV.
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
const radio = (h, nama, label) => new RegExp(`name="${nama}"[^>]*value="(\\d+)"[^>]*/?>\\s*(?:<!-- -->)?\\s*${label}`).exec(h)?.[1];
const formKeluar = await html("/catat?jenis=keluar");
const formMasuk = await html("/catat?jenis=masuk");
const idTunai = radio(formKeluar, "dompetId", "Tunai");
const idRek = radio(formKeluar, "dompetId", "Rekening");
const idTt = radio(formKeluar, "dompetId", "Saldo TikTok");
const katBahan = radio(formKeluar, "kategoriId", "Bahan baku");
const katPrive = radio(formKeluar, "kategoriId", "Prive");
const katJualan = radio(formMasuk, "kategoriId", "Hasil jualan");
pastikan(idTunai && idRek && idTt && katBahan && katPrive && katJualan, "pilihan dompet dan kategori tampil");
const catatPage = await html("/catat");
pastikan(!/pesanan masuk|kirim resi/i.test(catatPage) && catatPage.includes("Pindah uang"), "layar Catat hanya tiga pilihan");

const simpan = async (jenis, isian) => {
  const res = await kirimForm(`/catat?jenis=${jenis}`, { tanggal, ...isian });
  pastikan(res.status === 303 && (res.headers.get("location") ?? "").includes(`tersimpan=${jenis}`), `catat ${jenis}`);
};
await simpan("masuk", { jumlah: "27.000", dompetId: idTt, kategoriId: katJualan, keterangan: "Uji asap dana TikTok" });
await simpan("pindah", { jumlah: "27.000", biaya: "1.000", dompetId: idTt, dompetTujuanId: idRek });
await simpan("keluar", { jumlah: "5.000", dompetId: idRek, kategoriId: katBahan, keterangan: "Uji asap bahan" });
await simpan("keluar", { jumlah: "3.000", dompetId: idRek, kategoriId: katPrive, keterangan: "Uji asap prive" });

// Form yang sama dikirim dua kali (kunci sama) → hanya satu catatan
const formDobel = await html("/catat?jenis=keluar");
const kunci = /name="kunci" value="([^"]+)"/.exec(formDobel)?.[1];
pastikan(kunci, "form punya kunci sekali-pakai");
for (let i = 0; i < 2; i++) {
  const fd = new FormData();
  for (const m of formDobel.matchAll(/<input[^>]*type="hidden"[^>]*>/g)) {
    const nama = /name="([^"]*)"/.exec(m[0])?.[1];
    if (nama) fd.append(nama, dekode(/value="([^"]*)"/.exec(m[0])?.[1] ?? ""));
  }
  for (const [k, v] of Object.entries({ tanggal, jumlah: "1.111", dompetId: idRek, kategoriId: katBahan, keterangan: "Uji asap dobel" })) fd.set(k, v);
  await minta("/catat?jenis=keluar", { method: "POST", body: fd });
}

const beranda = await html("/");
pastikan((beranda.match(/>Uji asap dobel</g) ?? []).length === 1, "simpan dobel hanya tercatat sekali");
pastikan(beranda.includes("Uang pribadi, tidak dihitung laba"), "prive ditandai di jurnal");
const lap = await html("/laporan?rentang=hari");
pastikan(lap.includes("Uang keluar per kategori") && lap.includes("Prive"), "laporan per kategori tampil");
const csv = await (await minta("/laporan/unduh?rentang=hari")).text();
pastikan(csv.includes("Laba;") && csv.includes("Uji asap bahan"), "unduh CSV berisi ringkasan dan catatan");
const atur = await html("/pengaturan");
pastikan(atur.includes("Atur kategori") && atur.includes("Tambah kategori"), "halaman atur kategori tampil");
const keluarTanpaMasuk = await fetch(ALAMAT + "/laporan/unduh", { redirect: "manual" });
pastikan(keluarTanpaMasuk.status === 401, "unduh laporan tanpa masuk ditolak");
console.log("Semua uji asap lulus.");
