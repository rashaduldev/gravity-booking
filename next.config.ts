import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-hosted Docker target — produces .next/standalone with a slim server.
  output: "standalone",

  // Defence-in-depth global headers. Per-route CSP / X-Frame-Options for
  // /admin vs /embed are set dynamically in middleware.ts.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-DNS-Prefetch-Control", value: "on" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },

  images: {
    // Self-hosted standalone has no sharp binary, so the runtime image
    // optimizer (/_next/image) fails in the container even though `next dev`
    // works locally. Our assets are already webp at web sizes, so serve them
    // directly — reliable in production, no sharp dependency.
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "www.paypalobjects.com" },
      { protocol: "https", hostname: "demos.tuwebeconomica.cloud" },
    ],
  },

  typedRoutes: true,
};

export default nextConfig;
