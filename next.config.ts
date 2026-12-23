import type { NextConfig } from "next";

// Sent with every response. Kept to headers that can't break the app:
// a full script CSP would need per-request nonces, which would stop the
// static parts of the pages being served from the CDN.
const securityHeaders = [
  // Nobody can put our pages in a frame (clickjacking), plugins are off,
  // and forms and <base> can only point back at us.
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Share links carry the report id; other sites only see our domain.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // Our whole stylesheet is about 24 KB, so it goes inside the HTML instead of
  // being a separate render-blocking request.
  experimental: { inlineCss: true },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
