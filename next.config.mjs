/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Tailwind CSS is small; inlining it removes the render-blocking stylesheet request
    inlineCss: true,
  },
  images: {
    // Only local /public images are optimized; Repliers photos load from their CDN through
    // repliersImageLoader. No remotePatterns, so nobody can run remote URLs through /_next/image.
    // Widths stop at 1600, the widest source image; every width is another billed variant.
    deviceSizes: [640, 828, 1080, 1280, 1600],
    imageSizes: [64, 128, 256, 384],
    // 31 days. Local images are cached by content hash, so a replaced file still shows right away
    minimumCacheTTL: 2678400,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
