import { pgTable, serial, integer, text, date, timestamp } from "drizzle-orm/pg-core";

export const pengguna = pgTable("pengguna", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  nama: text("nama").notNull(),
  hashSandi: text("hash_sandi").notNull(),
  dibuat: timestamp("dibuat", { withTimezone: true }).notNull().defaultNow(),
});

export const dompet = pgTable("dompet", {
  id: serial("id").primaryKey(),
  penggunaId: integer("pengguna_id").notNull(),
  nama: text("nama").notNull(),
  jenis: text("jenis").notNull(),
  urutan: integer("urutan").notNull().default(0),
});

export const entri = pgTable("entri", {
  id: serial("id").primaryKey(),
  penggunaId: integer("pengguna_id").notNull(),
  tanggal: date("tanggal", { mode: "string" }).notNull(),
  jenis: text("jenis").notNull(),
  jumlah: integer("jumlah").notNull().default(0),
  biaya: integer("biaya").notNull().default(0),
  bungkus: integer("bungkus"),
  dompetId: integer("dompet_id"),
  dompetTujuanId: integer("dompet_tujuan_id"),
  pesananId: integer("pesanan_id"),
  resi: text("resi"),
  kurir: text("kurir"),
  keterangan: text("keterangan").notNull().default(""),
  dibuat: timestamp("dibuat", { withTimezone: true }).notNull().defaultNow(),
});

export type Entri = typeof entri.$inferSelect;
export type Dompet = typeof dompet.$inferSelect;
