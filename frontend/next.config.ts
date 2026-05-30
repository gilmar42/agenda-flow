import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  generateBuildId: async () => {
    return (
      process.env.NEXT_BUILD_ID ||
      process.env.GIT_COMMIT_SHA ||
      process.env.VERCEL_GIT_COMMIT_SHA ||
      null
    );
  },
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
