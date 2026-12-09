import type { NextConfig } from "next";
import { originsToDevHosts, parseCorsOrigins } from "./lib/cors";
import { readRootEnvValue } from "./lib/root-env";

function envFromRoot(key: string, fallback = ""): string {
  return process.env[key] ?? readRootEnvValue(key) ?? fallback;
}

if (!process.env.ADMIN_PASSWORD) {
  const adminPassword = readRootEnvValue("ADMIN_PASSWORD");
  if (adminPassword) {
    process.env.ADMIN_PASSWORD = adminPassword;
  }
}

const corsOriginRaw =
  process.env.CORS_ORIGIN ?? readRootEnvValue("CORS_ORIGIN") ?? "";
const allowedCorsOrigins = parseCorsOrigins(corsOriginRaw);
const corsOriginEnv =
  corsOriginRaw.trim() || allowedCorsOrigins.join(",");

// Security headers. HSTS and CSP stay in nginx (deploy/nginx/boxmag.conf.example)
// so they also cover responses Next.js never sees.
const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
];

// Local MinIO may be published under a non-localhost host (e.g. a Tailscale IP);
// let next/image load from whatever MINIO_PUBLIC_BASE_URL points at.
function minioRemotePattern() {
  const raw = envFromRoot("MINIO_PUBLIC_BASE_URL").trim();
  if (!raw) return [];
  try {
    const url = new URL(raw);
    const protocol = url.protocol.replace(":", "");
    if (protocol !== "http" && protocol !== "https") return [];
    return [
      {
        protocol: protocol as "http" | "https",
        hostname: url.hostname,
        ...(url.port ? { port: url.port } : {}),
        pathname: "/**",
      },
    ];
  } catch {
    return [];
  }
}

const nextConfig: NextConfig = {
  allowedDevOrigins: originsToDevHosts(allowedCorsOrigins),
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
  async redirects() {
    return [
      // The route was originally misspelled ("FETCO"); keep old links working.
      { source: "/boxesfetco", destination: "/boxesfefco", permanent: true },

      // URLs from the previous site that Google still crawls (Search Console
      // "Not found (404)"). Send them to their current equivalent so the old
      // links stop counting as broken. Specific rules first: first match wins.
      { source: "/home", destination: "/", permanent: true },
      { source: "/privacy", destination: "/privacy-policy", permanent: true },
      { source: "/:locale(en|en-gb)", destination: "/", permanent: true },
      { source: "/:locale(en|en-gb)/home", destination: "/", permanent: true },
      {
        source: "/:locale(en|en-gb)/content/:slug",
        destination: "/:slug",
        permanent: true,
      },
      {
        source: "/:locale(en|en-gb)/:path*",
        destination: "/:path*",
        permanent: true,
      },
    ];
  },
  images: {
    // Prefer serving CDN assets directly (see ProductCard). Local public/ assets
    // still use the optimizer; keep remotePatterns for any remaining next/image usage.
    dangerouslyAllowLocalIP: true,
    minimumCacheTTL: 60 * 60 * 24,
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "9000",
        pathname: "/**",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "9000",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "cdn.boxmag.eu",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "storage.boxmag.eu",
        pathname: "/**",
      },
      ...minioRemotePattern(),
    ],
  },
  env: {
    CORS_ORIGIN: corsOriginEnv,
    NEXT_PUBLIC_APP_ENV:
      process.env.NEXT_PUBLIC_APP_ENV ??
      readRootEnvValue("NEXT_PUBLIC_APP_ENV") ??
      (process.env.NODE_ENV === "production" ? "production" : "development"),
    // Compose / checklist use BACKEND_PUBLIC_URL; bake it as NEXT_PUBLIC for the client.
    NEXT_PUBLIC_BACKEND_URL:
      process.env.NEXT_PUBLIC_BACKEND_URL ??
      readRootEnvValue("NEXT_PUBLIC_BACKEND_URL") ??
      process.env.BACKEND_PUBLIC_URL ??
      readRootEnvValue("BACKEND_PUBLIC_URL") ??
      "",
    NEXT_PUBLIC_GOOGLE_MAPS_API_KEY:
      process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ??
      readRootEnvValue("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY") ??
      readRootEnvValue("GOOGLE_MAPS_API_KEY") ??
      "",
    GOOGLE_MAPS_API_KEY:
      process.env.GOOGLE_MAPS_API_KEY ??
      readRootEnvValue("GOOGLE_MAPS_API_KEY") ??
      readRootEnvValue("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY") ??
      "",
    SMTP_HOST:
      process.env.SMTP_HOST ?? readRootEnvValue("SMTP_HOST") ?? "smtp.gmail.com",
    SMTP_PORT: process.env.SMTP_PORT ?? readRootEnvValue("SMTP_PORT") ?? "587",
    SMTP_USER: process.env.SMTP_USER ?? readRootEnvValue("SMTP_USER") ?? "",
    SMTP_PASS: process.env.SMTP_PASS ?? readRootEnvValue("SMTP_PASS") ?? "",
    EMAIL_FROM:
      process.env.EMAIL_FROM ?? readRootEnvValue("EMAIL_FROM") ?? "",
    CONTACT_TO: envFromRoot("CONTACT_TO"),
    NEXT_PUBLIC_INFO_EMAIL: envFromRoot("NEXT_PUBLIC_INFO_EMAIL"),
    NEXT_PUBLIC_B2B_EMAIL: envFromRoot("NEXT_PUBLIC_B2B_EMAIL"),
    NEXT_PUBLIC_ORDERS_EMAIL:
      envFromRoot("NEXT_PUBLIC_ORDERS_EMAIL") ||
      envFromRoot("EMAIL_ORDERS_FROM"),
    NEXT_PUBLIC_BANK_IBAN_EUR: envFromRoot("NEXT_PUBLIC_BANK_IBAN_EUR"),
    DEV_DEMO_CUSTOMER_EMAIL: envFromRoot("DEV_DEMO_CUSTOMER_EMAIL"),
    DEV_AUTOFILL_EMAIL: envFromRoot("DEV_AUTOFILL_EMAIL"),
  },

  turbopack: {
    rules: {
      "*.svg": {
        loaders: ["@svgr/webpack"],
        as: "*.js",
      },
    },
  },
};

export default nextConfig;
