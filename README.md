# Catatan Usaha

Catatan keuangan pribadi yang sangat sederhana untuk pemilik usaha kecil (UMKM) yang berjualan, misalnya lewat TikTok Shop.
Dipakai satu orang, diisi manual dari HP. Fokusnya hanya uang: berapa yang masuk, berapa yang keluar, di mana uangnya sekarang, dan berapa labanya.

Dibuat dengan Next.js (App Router, TypeScript) dan PostgreSQL. Bisa dijalankan di VPS kecil.

## Isinya

- **Beranda / Jurnal:** total uang sekarang, saldo tiap dompet, ringkasan hari ini dan bulan ini, dan daftar catatan per tanggal.
- **Catat:** hanya tiga tombol: Uang masuk, Uang keluar, Pindah uang.
- **Samakan saldo:** ketik uang asli di tiap dompet (juga untuk saldo awal), selisihnya dicatat otomatis.
- **Laporan:** hari ini, minggu ini, bulan ini, atau pilih tanggal. Rincian per kategori, unduh Excel (CSV), dan cetak / simpan PDF.
- **Atur kategori:** ganti nama, tambah, atau sembunyikan kategori sesuai usahanya.

### Tiga jenis catatan

| Tombol | Kapan dipakai | Pengaruh ke uang |
|---|---|---|
| 💰 Uang masuk | Dana pesanan TikTok masuk ke saldo Seller Center, ada yang bayar langsung, atau menambah modal | Saldo dompet yang dipilih bertambah. |
| 💸 Uang keluar | Belanja bahan, produksi, kemasan, ongkir, iklan, atau ambil uang untuk pribadi | Saldo dompet yang dipilih berkurang. |
| 🔁 Pindah uang | Tarik saldo TikTok ke rekening, ambil tunai di ATM, setor tunai | Hanya pindah tempat. Total uang tetap, kecuali biaya (dihitung uang keluar). |

Penyesuaian saldo dibuat otomatis oleh *Samakan saldo*. Tiga dompet bawaan: **Tunai**, **Rekening / E-wallet**, **Saldo TikTok**.

### Kategori

Uang masuk dan uang keluar selalu diberi kategori. Kategori bawaan sengaja umum (tidak menyebut produk tertentu) dan bisa diubah:

- Uang masuk: **Hasil jualan**, **Tambah modal** 🔒
- Uang keluar: **Bahan baku**, **Produksi**, **Kemasan**, **Ongkir**, **Iklan & promosi**, **Lainnya**, **Prive (ambil untuk pribadi)** 🔒

Kategori bergembok tidak bisa diubah karena memengaruhi hitungan laba. Kategori yang sudah dipakai tidak bisa dihapus (catatan lama tetap utuh), tapi bisa disembunyikan.

### Aturan hitungnya

- **Uang masuk** = uang masuk berkategori usaha (misalnya Hasil jualan).
- **Uang keluar** = uang keluar berkategori usaha + biaya pindah uang.
- **Laba** = uang masuk − uang keluar. Hitungan uang sederhana, belum memperhitungkan stok.
- **Tambah modal** dan **Prive** ditampilkan terpisah: mengubah saldo, tapi tidak mengubah laba. Jadi laba usaha tetap jujur walau uang pribadi dan uang usaha bercampur.
- Penjualan lewat TikTok dicatat saat dananya masuk ke saldo Seller Center (sudah dipotong biaya TikTok), jadi tidak ada yang terhitung dua kali.
- Selalu berlaku: perubahan total saldo = laba + modal − prive + penyesuaian. Ini diuji otomatis.
- Tombol Simpan atau Samakan saldo yang tertekan dua kali tidak membuat catatan dobel.

Semua angka dihitung dari satu aturan di `src/lib/hitung.ts`, jadi saldo, beranda, laporan, dan file unduhan selalu cocok.

### Catatan lama

Versi sebelumnya punya 8 jenis catatan. Migrasi `002_tiga_tombol.sql` mengubahnya otomatis: Dana TikTok masuk dan pesanan yang dibayar langsung jadi *Uang masuk · Hasil jualan*, Belanja bahan jadi *Uang keluar · Bahan baku*, Pengeluaran jadi *Uang keluar · Lainnya*, Tarik dana jadi *Pindah uang*. Pesanan lewat TikTok, resi, dan catatan bebas lama disimpan sebagai arsip tanpa uang. Saldo dan laba tidak berubah.

## Contoh alur harian

1. **Pertama kali pakai:** buka *Samakan saldo*, isi uang tunai, saldo rekening, dan saldo TikTok saat ini. Itu jadi saldo awal.
2. **Pagi, belanja bahan:** Catat → Uang keluar → Rp60.000 · Bahan baku · dari Tunai.
3. **Dana pesanan TikTok masuk saldo Seller Center:** Catat → Uang masuk → Rp68.000 · ke Saldo TikTok · Hasil jualan.
4. **Tetangga beli langsung:** Catat → Uang masuk → Rp15.000 · ke Tunai · Hasil jualan.
5. **Tarik ke rekening:** Catat → Pindah uang → Rp68.000 dari Saldo TikTok ke Rekening, biaya kalau ada.
6. **Ambil uang untuk belanja rumah:** Catat → Uang keluar → Rp50.000 · Prive · dari Tunai.
7. **Malam:** buka *Laporan* → Hari ini. Sesekali *Samakan saldo* dengan uang asli.

## Menjalankan di komputer sendiri

Butuh Node.js 20.12 ke atas (disarankan 22) dan PostgreSQL.

```bash
npm install
cp .env.example .env        # lalu isi DATABASE_URL dan SESI_RAHASIA
npm run db:migrate          # buat tabel
npm run buat-akun -- email@contoh.com "Usaha Bu Ani"   # kata sandi ditanyakan
npm run dev                 # buka http://localhost:3000
```

Saat `npm run dev`, login jalan di http biasa. Di mode produksi, cookie login hanya dikirim lewat https kecuali `SESI_COOKIE_SECURE=false`.

Ganti kata sandi: `npm run buat-akun -- email@contoh.com --ganti-sandi`

## Tes

```bash
npm test          # tes aturan hitung, isian form, tanggal, CSV
npm run lint      # cek TypeScript

# Tes ujung-ke-ujung alur harian dengan database sungguhan.
# PERINGATAN: database tes dikosongkan, jangan pakai database utama.
DATABASE_URL_TES=postgres://user:sandi@localhost:5432/catatan_usaha_tes npm run test:alur

# Uji asap lewat HTTP ke aplikasi yang sedang jalan (menyimpan data sungguhan, pakai akun uji)
ALAMAT=http://127.0.0.1:3000 EMAIL=uji@contoh.com SANDI=... npm run test:asap
```

## Pasang di VPS

Lihat [DEPLOY.md](DEPLOY.md): pakai Docker Compose, atau Node + PM2, plus contoh Nginx dan https.

## Struktur singkat

```
src/app/(app)/        halaman setelah masuk: beranda, catat, entri/[id], cocokkan, laporan, pengaturan
src/app/masuk/        halaman masuk
src/app/aksi.ts       aksi server (simpan, hapus, masuk, keluar, cocokkan)
src/lib/hitung.ts     satu-satunya aturan uang (saldo & ringkasan)
src/lib/layanan.ts    baca/tulis database (selalu dibatasi per akun)
src/lib/validasi.ts   membaca isian form
db/migrasi/           file SQL tabel
scripts/              migrasi database dan buat akun
tests/                tes unit, tes alur, uji asap
```

## Ide lanjutan (sengaja belum dibuat)

- Stok bahan baku dan barang siap jual.
- Modal per barang (HPP) supaya laba per produk kelihatan.
- Pasang ke layar utama HP sebagai aplikasi (PWA).

Jangan commit file `.env` atau data penjualan asli ke repo ini.
