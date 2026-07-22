/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  compress: true,
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  experimental: {
    // Inline the (small) Tailwind CSS into the document head — removes a
    // render-blocking stylesheet request for faster first paint.
    inlineCss: true,
  },
}

export default nextConfig
