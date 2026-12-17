import { ambilDb } from "@/lib/db";
import { penggunaSekarang } from "@/lib/sesi";
import { daftarDompet, daftarKategori, laporan } from "@/lib/layanan";
import { hitungRentang } from "@/lib/tanggal";
import { csvLaporan } from "@/lib/laporan-csv";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const p = await penggunaSekarang();
  if (!p) return new Response("Silakan masuk dulu", { status: 401 });
  const u = new URL(req.url).searchParams;
  const r = hitungRentang(u.get("rentang") ?? undefined, u.get("dari") ?? undefined, u.get("sampai") ?? undefined);
  const db = ambilDb();
  const [lap, dompet, kategori] = await Promise.all([laporan(db, p.id, r.dari, r.sampai), daftarDompet(db, p.id), daftarKategori(db, p.id)]);
  const isi = csvLaporan({ dari: r.dari, sampai: r.sampai, ...lap }, new Map(dompet.map((d) => [d.id, d.nama])), kategori);
  return new Response(isi, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="laporan-${r.dari}_${r.sampai}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
