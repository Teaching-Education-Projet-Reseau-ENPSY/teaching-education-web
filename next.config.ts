import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Tailwind CSS 4 compilé par Turbopack (même réglage que la maquette).
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css"
      }
    }
  }
};

export default nextConfig;
