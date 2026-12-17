import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Hasil build mandiri: cukup folder .next/standalone untuk dijalankan di VPS
  output: "standalone",
  serverExternalPackages: ["pg", "bcryptjs"],
};

export default nextConfig;
