import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Auto-memoises components so typing in a form or dragging a slider only re-renders
  // what changed (keeps interactions fast on low-end clinic phones).
  reactCompiler: true,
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
