import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@vistacine/design-tokens",
    "@vistacine/contracts",
    "@vistacine/api-client",
  ],
  cacheComponents: true,
  partialPrefetching: true,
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
