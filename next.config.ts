import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    unoptimized: true, // R2-served images are handled by our proxy route
  },
};

export default nextConfig;
