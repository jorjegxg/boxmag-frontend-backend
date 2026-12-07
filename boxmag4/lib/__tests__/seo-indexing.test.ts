import { describe, expect, it } from "vitest";
import robots from "../../app/robots";
import { buildStaticSitemapXml } from "../sitemap-build";

import { pageMetadataFor, type PageSeoKey } from "../seo-pages";
import { LANGUAGES, withLocalePrefix } from "../../app/i18n/routing";

// INV-SEO-NOINDEX — every language version of these pages is noindex.
const PRIVATE_PAGES: Array<[string, PageSeoKey]> = [
  ["/account", "account"],
  ["/checkout", "checkout"],
  ["/registration", "registration"],
  ["/forgot-password", "forgotPassword"],
  ["/reset-password", "resetPassword"],
  ["/verify-email", "verifyEmail"],
  ["/order-summary", "orderSummary"],
  ["/business/order-success", "b2bOrderSuccess"],
  ["/newsletter/unsubscribe", "newsletterUnsubscribe"],
  ["/mobile-app-svg", "mobileAppSvg"],
];

describe("INV-SEO-NOINDEX", () => {
  it("robots.txt blocks only /admin/", () => {
    const rules = robots().rules;
    const rule = Array.isArray(rules) ? rules[0] : rules;
    expect(rule.disallow).toEqual(["/admin/"]);
  });

  it.each(PRIVATE_PAGES)("%s is noindex, follow in every language", (path, key) => {
    for (const language of LANGUAGES) {
      const meta = pageMetadataFor(key, language);
      expect(meta.robots).toEqual({ index: false, follow: true });
      const canonical = String(meta.alternates?.canonical ?? "");
      expect(canonical.endsWith(withLocalePrefix(path, language))).toBe(true);
    }
  });

  it("private pages are not in the sitemap", () => {
    const xml = buildStaticSitemapXml();
    for (const [path] of PRIVATE_PAGES) {
      expect(xml).not.toContain(`${path}</loc>`);
    }
  });
});
