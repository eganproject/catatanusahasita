-- Tabel awal Catatan Usaha
CREATE TABLE IF NOT EXISTS pengguna (
  id          SERIAL PRIMARY KEY,
  email       TEXT NOT NULL UNIQUE,
  nama        TEXT NOT NULL,
  hash_sandi  TEXT NOT NULL,
  dibuat      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tiga dompet bawaan tiap pengguna: tunai, rekening/e-wallet, saldo TikTok
CREATE TABLE IF NOT EXISTS dompet (
  id          SERIAL PRIMARY KEY,
  pengguna_id INTEGER NOT NULL REFERENCES pengguna(id) ON DELETE CASCADE,
  nama        TEXT NOT NULL,
  jenis       TEXT NOT NULL CHECK (jenis IN ('tunai', 'rekening', 'tiktok')),
  urutan      INTEGER NOT NULL DEFAULT 0,
  UNIQUE (pengguna_id, jenis)
);

-- Satu baris jurnal. Jumlah dalam rupiah (tanpa desimal).
CREATE TABLE IF NOT EXISTS entri (
  id               SERIAL PRIMARY KEY,
  pengguna_id      INTEGER NOT NULL REFERENCES pengguna(id) ON DELETE CASCADE,
  tanggal          DATE NOT NULL,
  jenis            TEXT NOT NULL CHECK (jenis IN (
                     'penjualan', 'kirim', 'dana_tiktok', 'tarik_dana',
                     'pengeluaran', 'belanja_bahan', 'catatan', 'penyesuaian')),
  jumlah           INTEGER NOT NULL DEFAULT 0,
  biaya            INTEGER NOT NULL DEFAULT 0,
  bungkus          INTEGER,
  dompet_id        INTEGER REFERENCES dompet(id) ON DELETE RESTRICT,
  dompet_tujuan_id INTEGER REFERENCES dompet(id) ON DELETE RESTRICT,
  pesanan_id       INTEGER REFERENCES entri(id) ON DELETE SET NULL,
  resi             TEXT,
  kurir            TEXT,
  keterangan       TEXT NOT NULL DEFAULT '',
  dibuat           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS entri_pengguna_tanggal ON entri (pengguna_id, tanggal DESC, id DESC);
CREATE INDEX IF NOT EXISTS entri_pesanan ON entri (pesanan_id);
