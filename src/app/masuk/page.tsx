import { redirect } from "next/navigation";
import { penggunaSekarang } from "@/lib/sesi";
import { FormMasuk } from "@/komponen/FormMasuk";

export const dynamic = "force-dynamic";

export default async function HalamanMasuk() {
  if (await penggunaSekarang()) redirect("/");
  return (
    <main className="wadah" style={{ paddingTop: 48 }}>
      <h1>📒 Catatan Usaha</h1>
      <p className="redup">Masuk untuk mencatat jualan hari ini.</p>
      <div className="kartu"><FormMasuk /></div>
    </main>
  );
}
