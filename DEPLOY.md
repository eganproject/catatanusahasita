# Pasang di VPS

Dua cara, pilih salah satu. Contoh perintah untuk Ubuntu/Debian.

## Siapkan database

Kalau PostgreSQL sudah ada di VPS, buat database dan user khusus:

```bash
sudo -u postgres psql -c "CREATE USER catatan WITH PASSWORD 'GANTI_SANDI_DB';"
sudo -u postgres psql -c "CREATE DATABASE catatan_usaha OWNER catatan;"
```

Lalu ambil kode dan siapkan `.env`:

```bash
git clone https://github.com/eganproject/catatanusahasita.git
cd catatanusahasita
cp .env.example .env
nano .env    # isi DATABASE_URL dan SESI_RAHASIA (buat dengan: openssl rand -base64 48)
```

## Cara A: Docker Compose (paling mudah)

```bash
# pasang Docker kalau belum ada
curl -fsSL https://get.docker.com | sh
```

- PostgreSQL di VPS sendiri: di `.env` pakai host `host.docker.internal`, contoh
  `DATABASE_URL=postgres://catatan:GANTI_SANDI_DB@host.docker.internal:5432/catatan_usaha`.
  Pastikan PostgreSQL menerima koneksi dari jaringan Docker (`listen_addresses` dan `pg_hba.conf`, biasanya `172.17.0.0/16`).
  Lalu: `docker compose up -d --build`
- Belum punya PostgreSQL: isi `SANDI_DB=...` dan
  `DATABASE_URL=postgres://catatan:SANDI_DB_YANG_SAMA@db:5432/catatan_usaha` di `.env`, lalu
  `docker compose --profile dengan-db up -d --build`

Tabel dibuat otomatis saat aplikasi mulai. Buat akun pemilik toko:

```bash
docker compose run --rm -it app node scripts/buat-akun.mjs email@contoh.com "Basreng Bu Ani"
```

Update versi baru: `git pull && docker compose up -d --build`

## Cara B: Node.js + PM2 (tanpa Docker)

```bash
# pasang Node.js 22
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
sudo npm install -g pm2

npm ci
npm run build
npm run db:migrate
npm run buat-akun -- email@contoh.com "Basreng Bu Ani"
pm2 start ecosystem.config.cjs
pm2 save && pm2 startup     # supaya jalan lagi setelah VPS restart
```

Update versi baru: `git pull && npm ci && npm run build && npm run db:migrate && pm2 restart catatan-usaha`

## Nginx dan https

```bash
sudo apt-get install -y nginx certbot python3-certbot-nginx
sudo cp deploy/nginx.conf /etc/nginx/sites-available/catatan-usaha
sudo nano /etc/nginx/sites-available/catatan-usaha   # ganti domainnya
sudo ln -s /etc/nginx/sites-available/catatan-usaha /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d catatan.domainanda.com
```

Arahkan dulu domain/subdomain (record A) ke IP VPS sebelum menjalankan certbot.

Login hanya jalan lewat https di mode produksi. Kalau mau uji sementara lewat http (tanpa domain), isi `SESI_COOKIE_SECURE=false` di `.env`, lalu kembalikan ke `true` setelah https aktif.

## Cadangan data

Cadangkan database secara rutin, misalnya tiap malam lewat cron:

```bash
pg_dump -U catatan -h localhost catatan_usaha | gzip > ~/cadangan/catatan-$(date +%F).sql.gz
```
