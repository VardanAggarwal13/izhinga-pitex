import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";
// Google sign-in (Google Identity Services) needs a few Google addresses, always allowed (script, styles, frame and
// requests under accounts.google.com/gsi/ only). Not tied to an env var, so it cannot silently go missing.
const GSI = "https://accounts.google.com/gsi/";
const DEFAULT_SLUG = process.env.NEXT_PUBLIC_DEFAULT_CAMPAIGN_SLUG || "pitex";

// Content Security Policy. Next.js inlines small bootstrap scripts, so 'unsafe-inline' is needed for
// scripts unless a per-request nonce is added (see docs/runbook.md). Everything else is locked to this origin.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} ${GSI}client`,
  `style-src 'self' 'unsafe-inline' ${GSI}style`,
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws: wss:" : ""} ${GSI}`,
  `frame-src 'self' ${GSI}`,
  "media-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // camera=(self): the staff QR scanner. Everything else the app does not use is off.
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  // The Google sign-in popup needs to talk back to this page, which plain same-origin would block.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
];

const nextConfig: NextConfig = {
  // A second build folder lets a production copy be built and tested beside the dev server (see scripts/loadtest).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // The test build shares tsconfig with the dev server, whose stale type files are not real errors (tsc is run separately).
  typescript: { ignoreBuildErrors: Boolean(process.env.NEXT_DIST_DIR) },
  poweredByHeader: false,
  // The main campaign lives at clean addresses ("/", "/register", "/spin" ...): they are served from the /c/<slug>
  // pages without changing the address bar, and the old /c/<slug>/... addresses redirect to them.
  // Set NEXT_PUBLIC_DEFAULT_CAMPAIGN_SLUG to point them at a different campaign.
  async rewrites() {
    const pages = ["register", "activities", "spin", "reward", "rewards", "about"];
    return {
      beforeFiles: [
        { source: "/", destination: `/c/${DEFAULT_SLUG}` },
        ...pages.map((p) => ({ source: `/${p}`, destination: `/c/${DEFAULT_SLUG}/${p}` })),
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async redirects() {
    return [
      // The team signs in at /admin only: the older addresses lead there.
      { source: "/staff/login", destination: "/admin", permanent: false },
      { source: "/staff", destination: "/admin", permanent: false },
      { source: "/staff/claims", destination: "/admin/claims", permanent: false },
      { source: "/admin/dashboard", destination: "/admin", permanent: false },
      { source: `/c/${DEFAULT_SLUG}`, destination: "/", permanent: false },
      { source: `/c/${DEFAULT_SLUG}/:page(register|activities|spin|reward|rewards|about)`, destination: "/:page", permanent: false },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // API responses (sessions, claims) must never be cached by browsers or CDNs.
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
      // The one exception: the public campaign details are identical for everyone, so the CDN may keep them briefly.
      { source: "/api/campaigns/:slug", headers: [{ key: "Cache-Control", value: "public, s-maxage=30, stale-while-revalidate=120" }] },
    ];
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
