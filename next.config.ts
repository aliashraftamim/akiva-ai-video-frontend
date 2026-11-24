import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets the dev server be opened from other devices on the LAN.
  allowedDevOrigins: ["10.10.27.103"],
  cacheComponents: true,
  partialPrefetching: true,
  async rewrites() {
    const backend = (process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000/api/v1").replace(/\/+$/, "");
    return [
      { source: "/api/v1/auth/:path*", destination: `${backend}/auth/:path*` },
      { source: "/api/v1/admin/:path*", destination: `${backend}/admin/:path*` },
      // Public box submission (multipart banner upload), so it also works from a LAN IP.
      { source: "/api/v1/boxes", destination: `${backend}/boxes` },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
