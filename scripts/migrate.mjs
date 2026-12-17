/**
 * Jalankan file SQL di db/migrasi secara berurutan (sekali saja per file).
 * Pakai: npm run db:migrate   (butuh DATABASE_URL, dibaca dari .env kalau ada)
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const FOLDER = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "db", "migrasi");

export async function migrasi(url, log = console.log) {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    await c.query("CREATE TABLE IF NOT EXISTS _migrasi (nama TEXT PRIMARY KEY, dijalankan TIMESTAMPTZ NOT NULL DEFAULT now())");
    const sudah = new Set((await c.query("SELECT nama FROM _migrasi")).rows.map((r) => r.nama));
    for (const f of readdirSync(FOLDER).filter((x) => x.endsWith(".sql")).sort()) {
      if (sudah.has(f)) continue;
      await c.query("BEGIN");
      try {
        await c.query(readFileSync(path.join(FOLDER, f), "utf8"));
        await c.query("INSERT INTO _migrasi (nama) VALUES ($1)", [f]);
        await c.query("COMMIT");
        log(`✔ ${f}`);
      } catch (e) {
        await c.query("ROLLBACK");
        throw e;
      }
    }
  } finally {
    await c.end();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  if (existsSync(".env")) process.loadEnvFile(".env");
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL belum diisi (cek file .env)");
    process.exit(1);
  }
  migrasi(url).then(() => console.log("Database siap."), (e) => { console.error(e.message ?? e); process.exit(1); });
}
