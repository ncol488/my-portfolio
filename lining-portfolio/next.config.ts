import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  // This must match your GitHub repository name exactly
  basePath: "/my-portfolio",
  env: {
    NEXT_PUBLIC_BASE_PATH: "/my-portfolio",
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
