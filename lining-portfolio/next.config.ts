import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  // Emit /projects/index.html etc. so every page loads directly on GitHub Pages
  trailingSlash: true,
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
