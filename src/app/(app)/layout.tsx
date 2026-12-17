import Link from "next/link";
import { wajibMasuk } from "@/lib/sesi";
import { ambilDb } from "@/lib/db";
import { pastikanDompetBawaan } from "@/lib/layanan";

export const dynamic = "force-dynamic";

export default async function LayoutAplikasi({ children }: { children: React.ReactNode }) {
  const p = await wajibMasuk();
  // Akun baru dari skrip buat-akun: tiga dompet bawaan dibuat di sini
  await pastikanDompetBawaan(ambilDb(), p.id);
  return (
    <>
      <main className="wadah">{children}</main>
      <nav className="nav-bawah" aria-label="Menu utama">
        <Link href="/"><span aria-hidden>🏠</span>Beranda</Link>
        <Link href="/catat" className="catat"><span aria-hidden>＋</span>Catat</Link>
        <Link href="/laporan"><span aria-hidden>📊</span>Laporan</Link>
      </nav>
    </>
  );
}
