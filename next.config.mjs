/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Client documents are uploaded through server actions; Vercel caps request bodies at 4.5 MB.
  experimental: {
    serverActions: { bodySizeLimit: "4mb" },
    // A page opened in the last minute, or preloaded in the last three, opens without asking the server.
    // Saving anything clears this at once; a colleague's change can show that much later.
    staleTimes: { dynamic: 60, static: 180 },
  },
  trailingSlash: false,
  compress: true,
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 900, 1080, 1200, 1920],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "fldethzjcxoenlyrbfve.supabase.co",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(self)",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
      {
        source: "/assets/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        // Content-hashed filenames, so they can be cached indefinitely.
        source: "/css/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/icon-512.png",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/index.html",
        destination: "/",
        permanent: true,
      },
      // Prefer www in one hop whenever the request reaches the app.
      // Vercel still upgrades bare HTTP→HTTPS on the same host first;
      // HSTS preload is what collapses that hop for browsers.
      {
        source: "/:path*",
        has: [
          { type: "host", value: "neohubspaces.in" },
          { type: "header", key: "x-forwarded-proto", value: "http" },
        ],
        destination: "https://www.neohubspaces.in/:path*",
        permanent: true,
      },
      {
        source: "/",
        has: [{ type: "host", value: "neohubspaces.in" }],
        destination: "https://www.neohubspaces.in/",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "neohubspaces.in" }],
        destination: "https://www.neohubspaces.in/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
