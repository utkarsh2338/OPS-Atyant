import type { NextConfig } from 'next'
const nextConfig: NextConfig = {
  // allow the network host for dev HMR when running on another machine
  // include both the bare host and full origin forms to satisfy different Next dev checks
  allowedDevOrigins: ['10.189.59.63', 'http://10.189.59.63:3000', 'http://localhost:3000'],
  experimental: {
    optimizePackageImports: ['lucide-react', 'recharts', '@hello-pangea/dnd'],
  },
}
export default nextConfig
