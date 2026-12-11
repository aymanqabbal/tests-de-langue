import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next.js otherwise (re)writes an AGENTS.md file at the project root on `next dev`
  agentRules: false,
  experimental: {
    agentUpgrade: false,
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
