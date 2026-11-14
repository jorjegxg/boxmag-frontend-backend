import { describe, expect, it } from "vitest";
import type { Metadata } from "next";
import robots from "../../app/robots";
import { buildStaticSitemapXml } from "../sitemap-build";

import { metadata as account } from "../../app/account/layout";
import { metadata as checkout } from "../../app/checkout/layout";
import { metadata as registration } from "../../app/registration/layout";
import { metadata as forgotPassword } from "../../app/forgot-password/layout";
import { metadata as resetPassword } from "../../app/reset-password/layout";
import { metadata as verifyEmail } from "../../app/verify-email/layout";
import { metadata as orderSummary } from "../../app/order-summary/layout";
import { metadata as b2bOrderSuccess } from "../../app/business/order-success/layout";
import { metadata as newsletterUnsubscribe } from "../../app/newsletter/unsubscribe/layout";
import { metadata as mobileAppSvg } from "../../app/mobile-app-svg/layout";

// INV-SEO-NOINDEX
const PRIVATE_PAGES: Array<[string, Metadata]> = [
  ["/account", account],
  ["/checkout", checkout],
  ["/registration", registration],
  ["/forgot-password", forgotPassword],
  ["/reset-password", resetPassword],
  ["/verify-email", verifyEmail],
  ["/order-summary", orderSummary],
  ["/business/order-success", b2bOrderSuccess],
  ["/newsletter/unsubscribe", newsletterUnsubscribe],
  ["/mobile-app-svg", mobileAppSvg],
];

describe("INV-SEO-NOINDEX", () => {
  it("robots.txt blocks only /admin/", () => {
    const rules = robots().rules;
    const rule = Array.isArray(rules) ? rules[0] : rules;
    expect(rule.disallow).toEqual(["/admin/"]);
  });

  it.each(PRIVATE_PAGES)("%s is noindex, nofollow", (path, meta) => {
    expect(meta.robots).toEqual({ index: false, follow: false });
    const canonical = String(meta.alternates?.canonical ?? "");
    expect(canonical.endsWith(path)).toBe(true);
  });

  it("private pages are not in the sitemap", () => {
    const xml = buildStaticSitemapXml();
    for (const [path] of PRIVATE_PAGES) {
      expect(xml).not.toContain(`${path}</loc>`);
    }
  });
});
