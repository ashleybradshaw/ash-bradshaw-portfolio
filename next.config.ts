import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@calcom/embed-react"],
  productionBrowserSourceMaps: false,
  async redirects() {
    return [
      { source: "/blog", destination: "/field-notes", permanent: true },
      { source: "/blog/:slug", destination: "/field-notes/:slug", permanent: true },
    ];
  },
  async rewrites() {
    return [
      { source: "/apple-touch-icon.png", destination: "/apple-icon.png" },
      {
        source: "/apple-touch-icon-precomposed.png",
        destination: "/apple-icon.png",
      },
    ];
  },
};

export default nextConfig;
