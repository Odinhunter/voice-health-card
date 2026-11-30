import type { NextConfig } from "next";

// Headers that apply to every response, including API routes and static files.
// The Content-Security-Policy is per-request (it carries a nonce), so it is set
// in src/proxy.ts instead.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  {
    // The app needs the microphone and camera on its own origin only.
    key: "Permissions-Policy",
    value: [
      "microphone=(self)",
      "camera=(self)",
      "geolocation=()",
      "payment=()",
      "usb=()",
      "bluetooth=()",
      "serial=()",
      "hid=()",
      "browsing-topics=()",
    ].join(", "),
  },
  // Only takes effect over HTTPS; harmless on localhost.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  // Produces a self-contained server in .next/standalone for a small Docker image.
  // (Vercel builds its own output, so this is skipped there.)
  output: process.env.VERCEL ? undefined : "standalone",
  // Only set for a copy hosted under a sub-path; empty for Docker and local runs.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
