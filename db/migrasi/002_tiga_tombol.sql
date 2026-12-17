-- Catat keuangan saja: tiga jenis catatan (uang masuk, uang keluar, pindah uang) + kategori yang bisa diatur.
-- Catatan lama diubah ke jenis baru. Pesanan TikTok, resi, dan catatan bebas lama disimpan sebagai arsip (tanpa uang).

CREATE TABLE IF NOT EXISTS kategori (
  id          SERIAL PRIMARY KEY,
  pengguna_id INTEGER NOT NULL REFERENCES pengguna(id) ON DELETE CASCADE,
  arah        TEXT NOT NULL CHECK (arah IN ('masuk', 'keluar')),
  nama        TEXT NOT NULL,
  -- usaha: dihitung ke laba. modal: uang pribadi masuk ke usaha. prive: uang usaha diambil untuk pribadi.
  sifat       TEXT NOT NULL DEFAULT 'usaha',
  kode        TEXT,
  urutan      INTEGER NOT NULL DEFAULT 0,
  tersembunyi BOOLEAN NOT NULL DEFAULT false,
  CHECK ((arah = 'masuk' AND sifat IN ('usaha', 'modal')) OR (arah = 'keluar' AND sifat IN ('usaha', 'prive'))),
  UNIQUE (pengguna_id, kode)
);
CREATE UNIQUE INDEX IF NOT EXISTS kategori_nama_unik ON kategori (pengguna_id, arah, lower(nama));

INSERT INTO kategori (pengguna_id, arah, nama, sifat, kode, urutan)
SELECT p.id, k.arah, k.nama, k.sifat, k.kode, k.urutan
FROM pengguna p
CROSS JOIN (VALUES
  ('masuk',  'Hasil jualan',                'usaha', 'jualan',     1),
  ('masuk',  'Tambah modal',                'modal', 'modal',      2),
  ('keluar', 'Bahan baku',                  'usaha', 'bahan_baku', 1),
  ('keluar', 'Produksi',                    'usaha', 'produksi',   2),
  ('keluar', 'Kemasan',                     'usaha', 'kemasan',    3),
  ('keluar', 'Ongkir',                      'usaha', 'ongkir',     4),
  ('keluar', 'Iklan & promosi',             'usaha', 'iklan',      5),
  ('keluar', 'Lainnya',                     'usaha', 'lainnya',    6),
  ('keluar', 'Prive (ambil untuk pribadi)', 'prive', 'prive',      7)
) AS k(arah, nama, sifat, kode, urutan)
ON CONFLICT DO NOTHING;

ALTER TABLE entri ADD COLUMN IF NOT EXISTS kategori_id INTEGER REFERENCES kategori(id) ON DELETE RESTRICT;
-- Kunci sekali-pakai dari form, supaya tombol Simpan yang tertekan dua kali tidak mencatat dobel.
ALTER TABLE entri ADD COLUMN IF NOT EXISTS kunci TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS entri_kunci_unik ON entri (pengguna_id, kunci) WHERE kunci IS NOT NULL;

ALTER TABLE entri DROP CONSTRAINT IF EXISTS entri_jenis_check;

-- Dana TikTok masuk dan pesanan yang dibayar langsung → Uang masuk, Hasil jualan
UPDATE entri e SET jenis = 'masuk', kategori_id = k.id
FROM kategori k
WHERE k.pengguna_id = e.pengguna_id AND k.kode = 'jualan'
  AND (e.jenis = 'dana_tiktok' OR (e.jenis = 'penjualan' AND e.dompet_id IS NOT NULL));

-- Belanja bahan → Uang keluar, Bahan baku. Pengeluaran → Uang keluar, Lainnya.
UPDATE entri e SET jenis = 'keluar', kategori_id = k.id
FROM kategori k
WHERE k.pengguna_id = e.pengguna_id AND k.kode = 'bahan_baku' AND e.jenis = 'belanja_bahan';

UPDATE entri e SET jenis = 'keluar', kategori_id = k.id
FROM kategori k
WHERE k.pengguna_id = e.pengguna_id AND k.kode = 'lainnya' AND e.jenis = 'pengeluaran';

-- Tarik dana → Pindah uang (kolom dompet asal, tujuan, dan biaya sama)
UPDATE entri SET jenis = 'pindah' WHERE jenis = 'tarik_dana';

-- Sisa jenis lama jadi arsip yang tidak memengaruhi uang
UPDATE entri SET jenis = 'arsip_pesanan' WHERE jenis = 'penjualan';
UPDATE entri SET jenis = 'arsip_resi' WHERE jenis = 'kirim';
UPDATE entri SET jenis = 'arsip_catatan' WHERE jenis = 'catatan';

ALTER TABLE entri ADD CONSTRAINT entri_jenis_check CHECK (jenis IN (
  'masuk', 'keluar', 'pindah', 'penyesuaian', 'arsip_pesanan', 'arsip_resi', 'arsip_catatan'));
ALTER TABLE entri ADD CONSTRAINT entri_kategori_wajib CHECK (jenis NOT IN ('masuk', 'keluar') OR kategori_id IS NOT NULL);
ALTER TABLE entri ADD CONSTRAINT entri_pindah_beda CHECK (jenis <> 'pindah' OR dompet_id IS DISTINCT FROM dompet_tujuan_id);
