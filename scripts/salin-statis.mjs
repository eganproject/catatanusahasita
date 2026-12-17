// Setelah build: salin file statis ke folder standalone supaya cukup jalankan .next/standalone/server.js
import { cpSync, existsSync } from "node:fs";
cpSync(".next/static", ".next/standalone/.next/static", { recursive: true });
if (existsSync("public")) cpSync("public", ".next/standalone/public", { recursive: true });
console.log("File statis disalin ke .next/standalone");
