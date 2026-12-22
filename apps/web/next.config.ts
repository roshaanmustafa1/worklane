import type { NextConfig } from "next"

// Hosted deployments serve the API under the web app's own address, so the
// session cookie stays first-party. Local development leaves this unset.
const apiProxy = process.env.API_PROXY_URL?.replace(/\/+$/, "")

const nextConfig: NextConfig = {
  devIndicators: false,
  async rewrites() {
    return apiProxy
      ? [{ source: "/api/:path*", destination: `${apiProxy}/api/:path*` }]
      : []
  },
}

export default nextConfig
