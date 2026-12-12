import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every API answer is live, so nothing here should be cached at build time.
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
