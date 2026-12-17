import { redirect } from "next/navigation";
import { penggunaSekarang } from "@/lib/sesi";
import { FormMasuk } from "@/komponen/FormMasuk";
import { Maskot } from "@/komponen/Maskot";
import { NAMA_MASKOT } from "@/lib/maskot";

export const dynamic = "force-dynamic";

export default async function HalamanMasuk() {
  if (await penggunaSekarang()) redirect("/");
  return (
    <main className="wadah masuk-halaman">
      <div className="maskot-tengah" style={{ marginTop: 56 }}><Maskot ukuran={120} sapaan={`Hai! Aku ${NAMA_MASKOT}. Kangen deh 💗`} /></div>
      <h1 className="judul-app">Catatan Usaha 💗</h1>
      <p className="redup sub">Yuk masuk, kita catat jualan hari ini bareng-bareng.</p>
      <div className="kartu"><FormMasuk /></div>
      <p className="redup kaki-manis">Dibuat dengan penuh lope 💕</p>
    </main>
  );
}
