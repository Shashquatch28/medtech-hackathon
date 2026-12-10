import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // All screening data lives client-side (mock API + localStorage), so the
  // Cache Components prerendering model adds nothing here; left off on purpose.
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
