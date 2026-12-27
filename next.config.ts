import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] }];
  },
  async rewrites() {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "https://mappingcrimefrance.onrender.com";
    return [
      { source: "/api/notifications/config", destination: apiUrl + "/push/config" },
      { source: "/api/notifications/subscription", destination: apiUrl + "/push/subscription" },
    ];
  },
};

export default nextConfig;
