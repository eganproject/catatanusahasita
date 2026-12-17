import { Pool } from "pg";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import * as skema from "./skema";

export type Db = NodePgDatabase<typeof skema>;

export function buatDb(url: string): { db: Db; pool: Pool } {
  const pool = new Pool({ connectionString: url, max: 5 });
  return { db: drizzle(pool, { schema: skema }), pool };
}

const g = globalThis as unknown as { __db?: Db };

/** Koneksi database bersama untuk aplikasi (dibuat sekali). */
export function ambilDb(): Db {
  if (!g.__db) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL belum diisi di .env");
    g.__db = buatDb(url).db;
  }
  return g.__db;
}
