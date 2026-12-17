import { describe, expect, it } from "vitest";
import { bacaRupiah, rupiah } from "@/lib/uang";
import { hariIni, hitungRentang } from "@/lib/tanggal";
import { keCsv } from "@/lib/csv";

describe("uang", () => {
  it("baca dan tulis rupiah", () => {
    expect(bacaRupiah("Rp 1.250.000")).toBe(1250000);
    expect(bacaRupiah("")).toBeNull();
    expect(rupiah(1250000)).toBe("Rp1.250.000");
    expect(rupiah(-5000)).toBe("-Rp5.000");
  });
});

describe("tanggal", () => {
  // 16 Des 2026 jam 20.00 UTC = 17 Des 2026 jam 03.00 WIB
  const t = new Date("2026-12-16T20:00:00Z");
  it("hari ini mengikuti WIB", () => expect(hariIni(t)).toBe("2026-12-17"));
  it("rentang minggu Senin–Minggu dan bulan", () => {
    expect(hitungRentang("minggu", undefined, undefined, t)).toMatchObject({ dari: "2026-12-14", sampai: "2026-12-20" });
    expect(hitungRentang("bulan", undefined, undefined, t)).toMatchObject({ dari: "2026-12-01", sampai: "2026-12-31" });
    expect(hitungRentang("pilih", "2026-12-10", "2026-12-01", t)).toMatchObject({ dari: "2026-12-01", sampai: "2026-12-10" });
    expect(hitungRentang("pilih", "salah", "2026-12-01", t)).toMatchObject({ kode: "hari", dari: "2026-12-17" });
  });
});

describe("csv", () => {
  it("memberi tanda kutip dan mencegah rumus", () => {
    const s = keCsv([["a;b", '=HYPERLINK("x")', 5]]);
    expect(s).toBe('\uFEFF"a;b";"\'=HYPERLINK(""x"")";5\r\n');
  });
});
