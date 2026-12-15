import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Во фрейме сайт показывает только сам себя (телефон на широком экране)
  headers: async () => [{ source: "/:path*", headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }, { key: "Content-Security-Policy", value: "frame-ancestors 'self'" }] }],
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
