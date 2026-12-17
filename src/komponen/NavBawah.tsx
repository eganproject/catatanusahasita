"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavBawah() {
  const jalur = usePathname();
  const aktif = (awal: string) => (awal === "/" ? jalur === "/" : jalur.startsWith(awal)) ? "page" : undefined;
  return (
    <nav className="nav-bawah" aria-label="Menu utama">
      <Link href="/" aria-current={aktif("/")}><span aria-hidden>🏡</span>Beranda</Link>
      <Link href="/catat" className="catat" aria-current={aktif("/catat")}><span aria-hidden>＋</span>Catat</Link>
      <Link href="/laporan" aria-current={aktif("/laporan")}><span aria-hidden>📈</span>Laporan</Link>
    </nav>
  );
}
