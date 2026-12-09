import type { Metadata } from "next";
import { getSiteBaseUrl } from "./site-url";
import type { Language } from "@/app/i18n/translations";
import {
  DEFAULT_LANGUAGE,
  HREFLANG,
  LANGUAGES,
  withLocalePrefix,
} from "@/app/i18n/routing";

/**
 * Shared metadata builder for public pages.
 *
 * Every public route is a Server Component wrapper whose only job is to export
 * `metadata` (or `generateMetadata`) built from here and render its client page.
 *
 * i18n (INV-I18N-URL): every public page exists in three versions — English
 * unprefixed, Romanian under `/ro`, German under `/de`. Each version's
 * canonical points at itself, and indexable pages list all three plus
 * `x-default` (English) as hreflang alternates.
 */

export const SITE_NAME = "Boxmag";

/** Google truncates around these lengths in the SERP. */
const TITLE_MAX = 60;
const DESCRIPTION_MAX = 160;

/** What the root layout's title template appends to every page title. */
export const TITLE_BRAND_SUFFIX = ` | ${SITE_NAME}`;

/** Room left for a page's own title so the full "<title> | Boxmag" fits 60 chars. */
export const PAGE_TITLE_MAX = TITLE_MAX - TITLE_BRAND_SUFFIX.length;

/** A word showing the name already says what the product is made of. */
const MATERIAL_PATTERN: Record<Language, RegExp> = {
  en: /corrugated|cardboard/i,
  ro: /carton/i,
  // "Karton" alone is the box, not the material: "Pizzakartons" still needs it.
  de: /wellpapp/i,
};

/** Whether a box type name already names the material ("Versandtaschen aus Wellpappe"). */
export function mentionsMaterial(name: string, language: Language): boolean {
  return MATERIAL_PATTERN[language].test(name);
}

const ADD_MATERIAL: Record<Language, (name: string) => string> = {
  en: (name) => `${name} — Corrugated Boxes`,
  // "Cutii pizza din carton ondulat" — not "… — cutii din carton ondulat",
  // which repeats "cutii" and calls an envelope a box.
  ro: (name) => `${name} din carton ondulat`,
  de: (name) => `${name} aus Wellpappe`,
};

/**
 * Search title of a product page (without the "| Boxmag" suffix): the box type
 * name plus the material, unless the name already mentions it or the result
 * would not fit next to the brand — then the name alone, never cut.
 */
export function productSeoTitle(name: string, language: Language): string {
  const trimmed = name.trim().replace(/\s+/g, " ");
  if (mentionsMaterial(trimmed, language)) return trimmed;
  const withMaterial = ADD_MATERIAL[language](trimmed);
  return withMaterial.length <= PAGE_TITLE_MAX ? withMaterial : trimmed;
}

/** 1200x630 share image used when a page has no image of its own. */
export const DEFAULT_OG_IMAGE = {
  url: "/og-image.jpg",
  width: 1200,
  height: 630,
  alt: "Boxmag — corrugated cardboard boxes",
} as const;

export type SeoInput = {
  /** Page title without the site suffix — the template appends "| Boxmag". */
  title: string;
  description: string;
  /** Route path starting with "/", without query string. */
  path: string;
  /** Absolute or root-relative image URL for Open Graph. */
  image?: string;
  type?: "website" | "article";
  /** Set for pages that should stay out of the index. */
  noIndex?: boolean;
  /** Language of this version; decides the canonical URL. Defaults to English. */
  language?: Language;
};

const OG_LOCALE: Record<Language, string> = {
  en: "en_GB",
  ro: "ro_RO",
  de: "de_DE",
};

/** Absolute URL of `path` in `language` ("/about", "ro" → https://…/ro/about). */
export function localizedUrl(path: string, language: Language): string {
  return absoluteUrl(withLocalePrefix(path, language));
}

/** hreflang map for `alternates.languages`: every language plus `x-default`. */
export function hreflangAlternates(path: string): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const language of LANGUAGES) {
    languages[HREFLANG[language]] = localizedUrl(path, language);
  }
  languages["x-default"] = localizedUrl(path, DEFAULT_LANGUAGE);
  return languages;
}

export function absoluteUrl(path: string): string {
  const siteUrl = getSiteBaseUrl();
  if (!path || path === "/") return siteUrl;
  return `${siteUrl}${path.startsWith("/") ? path : `/${path}`}`;
}

function truncate(value: string, max: number): string {
  const trimmed = value.trim().replace(/\s+/g, " ");
  if (trimmed.length <= max) return trimmed;
  const cut = trimmed.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

export function buildMetadata({
  title,
  description,
  path,
  image,
  type = "website",
  noIndex = false,
  language = DEFAULT_LANGUAGE,
}: SeoInput): Metadata {
  const url = localizedUrl(path, language);
  const safeTitle = truncate(title, TITLE_MAX);
  const safeDescription = truncate(description, DESCRIPTION_MAX);
  // Every page gets an og:image (Ahrefs flags "Open Graph tags incomplete"
  // otherwise). Root-relative URLs resolve against `metadataBase`.
  const images = image ? [{ url: image }] : [DEFAULT_OG_IMAGE];

  return {
    title: safeTitle,
    description: safeDescription,
    alternates: noIndex
      ? { canonical: url }
      : { canonical: url, languages: hreflangAlternates(path) },
    openGraph: {
      locale: OG_LOCALE[language],
      title: safeTitle,
      description: safeDescription,
      url,
      siteName: SITE_NAME,
      type,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: safeTitle,
      description: safeDescription,
      images: image ? [image] : [DEFAULT_OG_IMAGE.url],
    },
    // noindex but *follow*: these pages carry the site header/footer, and
    // "nofollow" would turn every one of those internal links into a
    // nofollow link (Ahrefs: "nofollow outgoing internal links").
    robots: noIndex
      ? { index: false, follow: true }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
        },
  };
}
