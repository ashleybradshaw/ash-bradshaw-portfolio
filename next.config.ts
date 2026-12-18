import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@calcom/embed-react"],
  async redirects() {
    return [
      { source: "/blog", destination: "/field-notes", permanent: true },
      { source: "/blog/:slug", destination: "/field-notes/:slug", permanent: true },
    ];
  },
};

export default nextConfig;
