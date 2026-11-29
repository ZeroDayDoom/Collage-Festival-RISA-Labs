import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Live analytics over SQLite: use classic dynamic rendering (force-dynamic pages),
  // not cacheComponents which forbids route segment config and caches shells.
  cacheComponents: false,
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
