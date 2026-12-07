import type { Language } from "./translations";

/**
 * URL-based locales (INV-I18N-URL): English lives on the unprefixed URLs,
 * Romanian under `/ro/*`, German under `/de/*`. `proxy.ts` rewrites the
 * prefixed URLs onto the same page files and passes the language to the
 * server render in the `LANGUAGE_HEADER` request header.
 */
export const LANGUAGES: readonly Language[] = ["en", "ro", "de"];
export const DEFAULT_LANGUAGE: Language = "en";

/** Request header `proxy.ts` sets so server components know the URL language. */
export const LANGUAGE_HEADER = "x-boxmag-language";
/** Remembers the visitor's last language; drives the redirect of unprefixed URLs. */
export const LANGUAGE_COOKIE = "boxmag.language";

/** Hreflang codes used in `<link rel="alternate">` and the sitemap. */
export const HREFLANG: Record<Language, string> = {
  en: "en",
  ro: "ro-RO",
  de: "de",
};

export const LOCALE_PREFIXES: Record<Language, string> = {
  en: "",
  ro: "/ro",
  de: "/de",
};

export function isLanguage(value: unknown): value is Language {
  return value === "en" || value === "ro" || value === "de";
}

export function getLanguageFromPathname(pathname: string): Language {
  if (pathname === "/ro" || pathname.startsWith("/ro/")) return "ro";
  if (pathname === "/de" || pathname.startsWith("/de/")) return "de";
  return "en";
}

export function stripLocalePrefix(pathname: string): string {
  if (pathname === "/ro" || pathname === "/de") return "/";
  if (pathname.startsWith("/ro/")) return pathname.slice(3) || "/";
  if (pathname.startsWith("/de/")) return pathname.slice(3) || "/";
  return pathname;
}

export function withLocalePrefix(pathname: string, language: Language): string {
  const basePath = stripLocalePrefix(pathname);
  const prefix = LOCALE_PREFIXES[language];
  if (!prefix) return basePath;
  return basePath === "/" ? prefix : `${prefix}${basePath}`;
}

/**
 * Paths that exist only once, without a language prefix: the admin (Romanian
 * only), API routes and files from `public/`.
 */
export function isUnlocalizedPath(pathname: string): boolean {
  return (
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/api" ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next") ||
    pathname.includes(".")
  );
}

/**
 * Adds the language prefix to an internal href ("/shop?x=1#y"). External
 * URLs, protocol-relative URLs, anchors, query-only hrefs and unlocalized
 * paths are returned unchanged.
 */
export function localizeHref(href: string, language: Language): string {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const match = /^([^?#]*)(.*)$/.exec(href);
  const pathname = match?.[1] || "/";
  const rest = match?.[2] ?? "";
  if (isUnlocalizedPath(pathname)) return href;
  return `${withLocalePrefix(pathname, language)}${rest}`;
}

/** Best match from an `Accept-Language` header among the site languages, or null. */
export function languageFromAcceptLanguage(header: string | null): Language | null {
  if (!header) return null;
  const ranked = header
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params
        .map((p) => p.trim())
        .find((p) => p.startsWith("q="));
      const quality = q ? Number.parseFloat(q.slice(2)) : 1;
      return {
        base: tag.trim().toLowerCase().split("-")[0],
        quality: Number.isFinite(quality) ? quality : 0,
        index,
      };
    })
    .filter((entry) => entry.base && entry.quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index);

  for (const entry of ranked) {
    if (isLanguage(entry.base)) return entry.base;
  }
  return null;
}
