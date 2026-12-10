import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Linting is not part of this MVP's toolchain; type-checking still runs during `next build`.
  eslint: { ignoreDuringBuilds: true },
  experimental: {
    serverActions: { bodySizeLimit: "2mb" },
  },
};

export default nextConfig;
