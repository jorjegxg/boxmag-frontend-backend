/**
 * Client- and server-safe backend API origin.
 * Production builds must set NEXT_PUBLIC_BACKEND_URL (no localhost fallback).
 */

function trimTrailingSlash(value: string): string {
  return value.endsWith("/") ? value.slice(0, -1) : value;
}

function isProductionAppEnv(): boolean {
  const appEnv = process.env.NEXT_PUBLIC_APP_ENV?.trim().toLowerCase() ?? "";
  return process.env.NODE_ENV === "production" || appEnv === "production";
}

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * A localhost backend URL only works in a browser on the same machine. When the
 * page itself was opened under another host (Tailscale name, LAN IP), point the
 * API at that host instead, keeping the port. Public URLs are left untouched.
 */
function followPageHost(base: string): string {
  if (typeof window === "undefined") return base;
  const pageHost = window.location.hostname;
  if (!pageHost || LOOPBACK_HOSTS.has(pageHost)) return base;
  try {
    const url = new URL(base);
    if (!LOOPBACK_HOSTS.has(url.hostname)) return base;
    url.hostname = pageHost;
    return trimTrailingSlash(url.toString());
  } catch {
    return base;
  }
}

/** Backend API origin for browser and server fetches. */
export function getBackendBaseUrl(): string {
  const fromEnv =
    process.env.NEXT_PUBLIC_BACKEND_URL?.trim() ||
    process.env.BACKEND_PUBLIC_URL?.trim();

  if (fromEnv) return followPageHost(trimTrailingSlash(fromEnv));

  if (isProductionAppEnv()) {
    throw new Error(
      "NEXT_PUBLIC_BACKEND_URL (or BACKEND_PUBLIC_URL) is required when NODE_ENV or NEXT_PUBLIC_APP_ENV is production",
    );
  }

  return followPageHost("http://localhost:3005");
}
