// Konfigurasi PM2 (tanpa Docker). Jalankan dari folder proyek setelah `npm run build`:
//   pm2 start ecosystem.config.cjs && pm2 save
module.exports = {
  apps: [
    {
      name: "catatan-usaha",
      script: ".next/standalone/server.js",
      node_args: "--env-file=.env",
      env: { NODE_ENV: "production", PORT: "3000", HOSTNAME: "127.0.0.1" },
      max_memory_restart: "300M",
    },
  ],
};
