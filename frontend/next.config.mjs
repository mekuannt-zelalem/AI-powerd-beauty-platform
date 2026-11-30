/** @type {import('next').NextConfig} */
const apiTarget = (process.env.API_PROXY_TARGET || "http://localhost:4000").replace(/\/$/, "");

const nextConfig = {
  output: "standalone",
  reactStrictMode: true,
  images: { unoptimized: true },
  // Proxy API and uploaded images through the web origin so the browser only talks to one host.
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${apiTarget}/api/:path*` },
      { source: "/uploads/:path*", destination: `${apiTarget}/uploads/:path*` },
    ];
  },
};

export default nextConfig;
