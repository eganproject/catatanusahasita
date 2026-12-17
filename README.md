# Catatan Usaha

Jurnal usaha harian yang sangat sederhana untuk penjual online pemula, misalnya penjual basreng di TikTok Shop.
Semua diisi manual dari HP: tidak perlu printer resi, scanner, atau integrasi apa pun.

Dibuat dengan Next.js (App Router, TypeScript) dan PostgreSQL. Bisa dijalankan di VPS kecil.

## Isinya

- **Beranda / Jurnal:** daftar catatan per tanggal, total uang sekarang, saldo tiap dompet, ringkasan hari ini dan bulan ini, serta daftar pesanan yang belum dikirim.
- **Catat:** satu tombol besar, pilih jenisnya, isi sedikit, simpan.
- **Laporan:** hari ini, minggu ini, bulan ini, atau pilih tanggal. Ada unduh Excel (CSV) dan tampilan cetak / simpan PDF dari browser.
- **Cocokkan saldo:** ketik uang asli di tiap dompet, selisihnya dicatat otomatis.
- **Masuk dengan email dan kata sandi.** Data tiap akun terpisah.

### Jenis catatan

| Jenis | Kapan dipakai | Pengaruh ke uang |
|---|---|---|
| 🛒 Pesanan masuk | Ada yang beli | Lewat TikTok: hanya dicatat sebagai omzet, uangnya nanti lewat "Dana TikTok masuk". Dibayar langsung (tunai/transfer): uang masuk ke dompet itu. |
| 📦 Kirim resi | Paket dikirim | Tidak ada uang. Dihubungkan ke pesanannya, jadi pesanan berubah jadi "Dikirim". |
| 💰 Dana TikTok masuk | Dana cair di Seller Center (sekali sehari) | Uang masuk ke **Saldo TikTok**. Isi angka yang sudah dipotong biaya TikTok. |
| 🏦 Tarik dana | Saldo TikTok ditarik ke rekening | Hanya **pindah saldo**, bukan pemasukan. Biaya tarik dicatat sebagai pengeluaran. |
| 💸 Pengeluaran | Ongkir, plastik, iklan, dll | Uang keluar dari dompet yang dipilih. |
| 🧺 Belanja bahan | Singkong, bumbu, minyak | Uang keluar dari dompet yang dipilih. |
| 📝 Catatan | Catatan bebas | Tidak ada uang. |
| ⚖️ Penyesuaian saldo | Dibuat oleh "Cocokkan saldo" | Mengubah saldo, **tidak** dihitung ke laba. |

Tiga dompet bawaan: **Tunai**, **Rekening / E-wallet**, **Saldo TikTok**.

### Aturan hitungnya (supaya tidak terhitung dua kali)

- **Uang masuk** = pesanan yang dibayar langsung + dana TikTok yang cair.
- **Uang keluar** = pengeluaran + belanja bahan + biaya tarik dana.
- **Laba kasar** = uang masuk − uang keluar. Ini hitungan uang sederhana, belum memperhitungkan stok yang belum terjual.
- **Omzet pesanan** ditampilkan terpisah sebagai info penjualan. Pesanan lewat TikTok **tidak** masuk "uang masuk", karena uangnya baru dihitung saat "Dana TikTok masuk". Jadi tidak ada yang terhitung dua kali.
- Selalu berlaku: perubahan total saldo = laba kasar + penyesuaian. Ini diuji otomatis.

Semua angka dihitung dari satu aturan di `src/lib/hitung.ts`, jadi saldo, beranda, laporan, dan file unduhan selalu cocok.

## Contoh alur harian

1. **Pertama kali pakai:** buka *Cocokkan saldo*, isi uang tunai, saldo rekening, dan saldo TikTok saat ini. Itu jadi saldo awal.
2. **Pagi, belanja bahan:** Catat → Belanja bahan → Rp60.000 dari Tunai, "Singkong & bumbu".
3. **Ada pesanan di TikTok:** Catat → Pesanan masuk → Rp30.000, 2 bungkus, dibayar lewat TikTok, "Rina, pedas".
4. **Paket dikirim:** di Beranda muncul "1 pesanan belum dikirim" → tekan **Catat resi** → pilih kurir, tempel nomor resi.
5. **Dana TikTok cair:** Catat → Dana TikTok masuk → isi angka yang cair di Seller Center. Saldo TikTok bertambah.
6. **Tarik ke rekening:** Catat → Tarik dana → jumlah yang ditarik, biaya tarik kalau ada, masuk ke Rekening.
7. **Beli plastik:** Catat → Pengeluaran → Rp10.000 dari Rekening.
8. **Malam:** buka *Laporan* → Hari ini. Lihat uang masuk, uang keluar, laba kasar, dan resi yang dikirim. Sesekali *Cocokkan saldo* dengan uang asli.

## Menjalankan di komputer sendiri

Butuh Node.js 20.12 ke atas (disarankan 22) dan PostgreSQL.

```bash
npm install
cp .env.example .env        # lalu isi DATABASE_URL dan SESI_RAHASIA
npm run db:migrate          # buat tabel
npm run buat-akun -- email@contoh.com "Basreng Bu Ani"   # kata sandi ditanyakan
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
src/app/(app)/        halaman setelah masuk: beranda, catat, entri/[id], cocokkan, laporan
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

- Stok bahan baku dan basreng siap jual.
- Modal per bungkus (HPP) supaya laba per pesanan kelihatan.
- Kategori pengeluaran (ongkir, kemasan, iklan).
- Pasang ke layar utama HP sebagai aplikasi (PWA).

Jangan commit file `.env` atau data penjualan asli ke repo ini.
