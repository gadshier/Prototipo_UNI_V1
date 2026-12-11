import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  // Compilación estática: `out/` se sirve con cualquier servidor de archivos.
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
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
