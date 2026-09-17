import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    const internalApiUrl =
      process.env.INTERNAL_API_URL ||
      // `rewrites` is evaluated while Next builds the application. In a
      // production Docker build the API lives on the compose network, not in
      // the frontend container itself.
      (process.env.NODE_ENV === 'production'
        ? 'http://backend:3001'
        : 'http://localhost:3001');

    // Keeps /api working when a platform proxies directly to the Next server.
    return [
      {
        source: '/api/:path*',
        destination: `${internalApiUrl}/api/:path*`,
      },
    ];
  },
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
