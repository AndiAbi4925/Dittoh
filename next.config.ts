import type { NextConfig } from "next";
import { buildSecurityHeaders } from "./src/lib/security-headers";

const projectRoot = process.cwd();

const CROSS_ORIGIN_ISOLATION_HEADERS = [
  {
    key: "Cross-Origin-Opener-Policy",
    value: "same-origin",
  },
  {
    key: "Cross-Origin-Embedder-Policy",
    value: "require-corp",
  },
];

const SAME_ORIGIN_RESOURCE_HEADERS = [
  {
    key: "Cross-Origin-Resource-Policy",
    value: "same-origin",
  },
  {
    key: "Cross-Origin-Embedder-Policy",
    value: "require-corp",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  outputFileTracingRoot: projectRoot,
  turbopack: {
    root: projectRoot,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: buildSecurityHeaders(),
      },
      ...[
        "/",
        "/tools",
        "/tools/:path*",
        "/convert",
        "/convert/:path*",
        "/video",
        "/text",
        "/studio",
        "/studio/:path*",
      ].map((source) => ({
        source,
        headers: CROSS_ORIGIN_ISOLATION_HEADERS,
      })),
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Service-Worker-Allowed",
            value: "/",
          },
          ...SAME_ORIGIN_RESOURCE_HEADERS,
        ],
      },
      {
        source: "/manifest.webmanifest",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=3600",
          },
          ...SAME_ORIGIN_RESOURCE_HEADERS,
        ],
      },
      {
        source: "/wasm/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
          ...SAME_ORIGIN_RESOURCE_HEADERS,
        ],
      },
      {
        source: "/_next/static/:path*",
        headers: SAME_ORIGIN_RESOURCE_HEADERS,
      },
    ];
  },
};

export default nextConfig;
