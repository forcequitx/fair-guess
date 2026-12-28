import path from "node:path";

import type { NextConfig } from "next";

const isDevelopment = process.env.NODE_ENV === "development";
const indexerUrl = process.env.INDEXER_URL ?? "http://127.0.0.1:3001";

/** The browser talks to the site itself, a Stellar RPC, the test exchange and the test faucet. */
const connections = [
  "'self'",
  new URL(process.env.NEXT_PUBLIC_RPC_URL ?? "https://soroban-testnet.stellar.org").origin,
  "https://horizon-testnet.stellar.org",
  "https://friendbot.stellar.org",
];

const contentSecurityPolicy = [
  "default-src 'self'",
  /** Static pages cannot carry a nonce, so the scripts that Next.js writes into them need this. */
  `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  /** Stellar Wallets Kit loads the icons of the wallets from these places. */
  "img-src 'self' blob: data: https://stellar.creit.tech https://uni.onekey-asset.com https://scopuly.com",
  `connect-src ${connections.join(" ")}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = {
  "Content-Security-Policy": contentSecurityPolicy,
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  /** Some wallets answer through a popup, which a stricter value would cut off. */
  "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
};

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  typedRoutes: true,
  reactCompiler: true,
  poweredByHeader: false,
  /** `npm start` runs `next dev` for visitors, so hide its indicator that covers the menu. */
  devIndicators: false,
  /** Otherwise `next dev` writes a block of its own into an `AGENTS.md`. */
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    /** On the server the program cannot write to its own folder, so finished pages stay in memory. */
    isrFlushToDisk: false,
    /** In Next.js 16.5.3, `next dev` crashes on a cache saved before larger changes to the code. */
    turbopackFileSystemCacheForDev: false,
  },
  output: "standalone",
  outputFileTracingRoot: path.join(import.meta.dirname, "../.."),
  /** No page resizes images. The tool for it differs per system, and without it one build runs on all. */
  images: { unoptimized: true },
  outputFileTracingExcludes: {
    "next-server": ["../../node_modules/**/@img/**", "../../node_modules/**/sharp/**"],
  },
  transpilePackages: ["@fair-guess/kit", "@fair-guess/service-kit"],
  headers: () =>
    Promise.resolve([
      {
        source: "/:path*",
        headers: Object.entries(securityHeaders).map(([key, value]) => ({ key, value })),
      },
    ]),
  /** On the server, Caddy sends these requests to the indexer before they reach Next.js. */
  rewrites: () =>
    Promise.resolve(
      isDevelopment ? [{ source: "/api/:path*", destination: `${indexerUrl}/api/:path*` }] : [],
    ),
};

export default nextConfig;
