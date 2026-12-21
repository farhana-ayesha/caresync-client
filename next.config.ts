import type { NextConfig } from "next";

// Backend origin for the same-origin API proxy. Changing it requires a rebuild.
const apiTarget = (process.env.API_PROXY_TARGET || "http://localhost:5000").replace(
  /\/+$/,
  ""
);

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiTarget}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
