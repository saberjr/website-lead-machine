import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // Pin the workspace root so Next ignores the stray lockfile in $HOME.
  turbopack: {
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
