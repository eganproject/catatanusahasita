import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ambilDb } from "./db";
import { ambilPengguna } from "./akun";

const NAMA = "sesi";
const UMUR = 60 * 60 * 24 * 30; // 30 hari

function kunci() {
  const r = process.env.SESI_RAHASIA;
  if (!r || r.length < 32) throw new Error("SESI_RAHASIA di .env harus diisi minimal 32 karakter");
  return new TextEncoder().encode(r);
}

export async function mulaiSesi(id: number) {
  const token = await new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setSubject(String(id)).setIssuedAt().setExpirationTime(`${UMUR}s`).sign(kunci());
  (await cookies()).set(NAMA, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.SESI_COOKIE_SECURE !== "false",
    path: "/",
    maxAge: UMUR,
  });
}

export async function akhiriSesi() {
  (await cookies()).delete(NAMA);
}

export async function penggunaSekarang() {
  const token = (await cookies()).get(NAMA)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, kunci(), { algorithms: ["HS256"] });
    const id = Number(payload.sub);
    return Number.isInteger(id) ? await ambilPengguna(ambilDb(), id) : null;
  } catch {
    return null;
  }
}

/** Dipanggil di setiap halaman & aksi: belum masuk → ke halaman Masuk. */
export async function wajibMasuk() {
  const p = await penggunaSekarang();
  if (!p) redirect("/masuk");
  return p;
}
