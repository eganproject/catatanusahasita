import { wajibMasuk } from "@/lib/sesi";
import { ambilDb } from "@/lib/db";
import { pastikanDompetBawaan } from "@/lib/layanan";
import { NavBawah } from "@/komponen/NavBawah";

export const dynamic = "force-dynamic";

export default async function LayoutAplikasi({ children }: { children: React.ReactNode }) {
  const p = await wajibMasuk();
  // Akun baru dari skrip buat-akun: tiga dompet bawaan dibuat di sini
  await pastikanDompetBawaan(ambilDb(), p.id);
  return (
    <>
      <main className="wadah">{children}</main>
      <NavBawah />
    </>
  );
}
