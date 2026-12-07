import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  getAdminPassword,
  isAdminPublicRoute,
  isAdminRoute,
  isAdminSessionValid,
} from "./lib/admin-auth";
import { applyCorsHeaders, isAllowedCorsOrigin } from "./lib/cors";
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_COOKIE,
  LANGUAGE_HEADER,
  getLanguageFromPathname,
  isLanguage,
  isUnlocalizedPath,
  languageFromAcceptLanguage,
  stripLocalePrefix,
  withLocalePrefix,
} from "./app/i18n/routing";
import type { Language } from "./app/i18n/translations";


async function handleAdminAuth(
  request: NextRequest,
): Promise<NextResponse | null> {
  const { pathname } = request.nextUrl;
  if (!isAdminRoute(pathname)) return null;

  const configuredPassword = getAdminPassword();
  const sessionToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const isAuthenticated = await isAdminSessionValid(
    sessionToken,
    configuredPassword,
  );

  if (isAdminPublicRoute(pathname)) {
    if (isAuthenticated) {
      const nextPath = request.nextUrl.searchParams.get("next");
      const redirectPath =
        nextPath && nextPath.startsWith("/admin") ? nextPath : "/admin";
      return NextResponse.redirect(new URL(redirectPath, request.url));
    }
    return null;
  }

  if (!configuredPassword) {
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("error", "config");
    return NextResponse.redirect(loginUrl);
  }

  if (!isAuthenticated) {
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return null;
}

function handleApiCors(request: NextRequest): NextResponse | null {
  if (!request.nextUrl.pathname.startsWith("/api")) {
    return null;
  }

  const origin = request.headers.get("origin");

  if (request.method === "OPTIONS") {
    if (!isAllowedCorsOrigin(origin)) {
      return new NextResponse(null, { status: 403 });
    }
    const headers = new Headers();
    applyCorsHeaders(headers, origin);
    return new NextResponse(null, { status: 204, headers });
  }

  const response = NextResponse.next();
  applyCorsHeaders(response.headers, origin);
  return response;
}

function isStaticPath(pathname: string) {
  return (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/svgs") ||
    pathname.startsWith("/pictures") ||
    pathname.startsWith("/placeholders") ||
    pathname.includes(".")
  );
}

/**
 * Next.js runs the proxy a second time for the destination of a rewrite
 * (`/ro/about` → `/about`). This per-process token, sent along with the
 * language header on the rewrite, lets that second pass recognise the
 * language set by the first one; a client cannot forge it, so a hand-made
 * language header on an English URL is ignored.
 */
const REWRITE_TOKEN_HEADER = "x-boxmag-language-token";
const REWRITE_TOKEN = crypto.randomUUID();

function isLocaleRewritePass(request: NextRequest): boolean {
  return (
    request.headers.get(REWRITE_TOKEN_HEADER) === REWRITE_TOKEN &&
    isLanguage(request.headers.get(LANGUAGE_HEADER))
  );
}

const BOT_USER_AGENT = /bot|crawl|spider|slurp|facebookexternalhit|preview|lighthouse/i;

/** Next.js passes request headers set here on to server components (`headers()`). */
function requestHeadersWithLanguage(
  request: NextRequest,
  language: Language,
): Headers {
  const headers = new Headers(request.headers);
  headers.set(LANGUAGE_HEADER, language);
  if (language === DEFAULT_LANGUAGE) {
    headers.delete(REWRITE_TOKEN_HEADER);
  } else {
    headers.set(REWRITE_TOKEN_HEADER, REWRITE_TOKEN);
  }
  return headers;
}

function setLanguageCookie(response: NextResponse, language: Language) {
  response.cookies.set(LANGUAGE_COOKIE, language, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
}

/**
 * `/ro/*` and `/de/*` (INV-I18N-URL): served from the same page files through
 * a rewrite, with the language in a request header. Unlocalized paths
 * (admin, API, files) under a prefix redirect to their only URL, so the
 * prefix can never skip the admin check.
 */
function handleLocalePrefix(request: NextRequest): NextResponse | null {
  const { pathname } = request.nextUrl;
  const language = getLanguageFromPathname(pathname);
  if (language === DEFAULT_LANGUAGE) return null;

  const internalPath = stripLocalePrefix(pathname);
  const url = request.nextUrl.clone();
  url.pathname = internalPath;

  if (isUnlocalizedPath(internalPath)) {
    return NextResponse.redirect(url, 308);
  }

  // Next serves a rewrite internally only when its origin equals the server's
  // own plain-HTTP origin. Behind nginx, nextUrl takes `https` from
  // X-Forwarded-Proto, and Next would then proxy the request to itself over
  // TLS ("Failed to proxy https://localhost:…", EPROTO → 500).
  url.protocol = "http:";

  const response = NextResponse.rewrite(url, {
    request: { headers: requestHeadersWithLanguage(request, language) },
  });
  setLanguageCookie(response, language);
  return response;
}

/**
 * Unprefixed (English) URL. A visitor whose saved language — or, on a first
 * visit, browser language — is Romanian or German is sent to that version.
 * Crawlers are never redirected: they index each URL as it is and find the
 * other versions through hreflang.
 */
function handleDefaultLocale(request: NextRequest): NextResponse {
  const cookieLanguage = request.cookies.get(LANGUAGE_COOKIE)?.value;
  const isPageRequest = request.method === "GET" || request.method === "HEAD";

  let preferred: Language | null = null;
  if (isLanguage(cookieLanguage)) {
    preferred = cookieLanguage;
  } else if (!BOT_USER_AGENT.test(request.headers.get("user-agent") ?? "")) {
    preferred = languageFromAcceptLanguage(request.headers.get("accept-language"));
  }

  if (isPageRequest && preferred && preferred !== DEFAULT_LANGUAGE) {
    const url = request.nextUrl.clone();
    url.pathname = withLocalePrefix(request.nextUrl.pathname, preferred);
    const response = NextResponse.redirect(url, 307);
    response.headers.set("Vary", "Cookie, Accept-Language");
    return response;
  }

  const response = NextResponse.next({
    request: { headers: requestHeadersWithLanguage(request, DEFAULT_LANGUAGE) },
  });
  if (cookieLanguage !== DEFAULT_LANGUAGE) {
    setLanguageCookie(response, DEFAULT_LANGUAGE);
  }
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const apiCorsResponse = handleApiCors(request);
  if (apiCorsResponse) {
    return apiCorsResponse;
  }

  const localeResponse = handleLocalePrefix(request);
  if (localeResponse) {
    return localeResponse;
  }

  const adminAuthResponse = await handleAdminAuth(request);
  if (adminAuthResponse) {
    return adminAuthResponse;
  }

  if (isLocaleRewritePass(request)) {
    return NextResponse.next();
  }

  if (isStaticPath(pathname) || isUnlocalizedPath(pathname)) {
    return NextResponse.next();
  }

  return handleDefaultLocale(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"],
};
