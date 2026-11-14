import type { MetadataRoute } from "next";
import { getSiteBaseUrl } from "@/lib/site-url";

/**
 * Only /admin is blocked from crawling. Private public-facing pages (account,
 * checkout, registration, password reset, order summary, …) are kept out of
 * Google with a `noindex` meta tag instead (`buildMetadata({ noIndex: true })`
 * in their layout.tsx). A robots.txt Disallow would stop Google from reading
 * that tag, and linked URLs could still end up indexed ("Indexed, though
 * blocked by robots.txt").
 */
export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteBaseUrl();

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin/"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
