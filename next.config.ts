import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  experimental: {
    // Auth middleware buffers request bodies; the default 10MB limit silently
    // truncates full newspaper PDFs, which are often 20–60MB.
    proxyClientMaxBodySize: '100mb',
  },
};

export default nextConfig;
