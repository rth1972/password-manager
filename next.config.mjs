/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ["192.168.1.19"],
  headers: async () => [
    // API-specific headers (CSP and general security headers are in middleware.ts)
    {
      source: "/api/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Cache-Control",          value: "no-store, no-cache, must-revalidate, proxy-revalidate" },
        { key: "Pragma",                 value: "no-cache" },
      ],
    },
  ],
};

export default nextConfig;
