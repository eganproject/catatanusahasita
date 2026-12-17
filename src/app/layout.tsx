import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fredoka";
import "@fontsource-variable/nunito";
import "./globals.css";

export const metadata: Metadata = {
  title: "Catatan Usaha",
  description: "Jurnal usaha harian sederhana untuk penjual online pemula.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffe0ea" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
