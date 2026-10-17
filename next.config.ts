import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  /* --- Next.js config  --- */
  reactStrictMode: false,
  reactCompiler: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [
      {
        hostname: "localhost",
      },
    ],
  },
}

export default nextConfig
