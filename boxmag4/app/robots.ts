import type { MetadataRoute } from "next";
import { getSiteBaseUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteBaseUrl();

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        // No trailing slash: robots rules are prefix matches, so "/checkout/"
        // would leave "/checkout" itself crawlable.
        "/admin",
        "/checkout",
        "/account",
        "/order-summary",
        "/business/order-success",
        "/registration",
        "/verify-email",
        "/forgot-password",
        "/reset-password",
        "/mobile-app-svg",
      ],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
