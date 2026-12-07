// @vitest-environment node
import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "../../proxy";
import {
  LANGUAGE_COOKIE,
  LANGUAGE_HEADER,
  languageFromAcceptLanguage,
  localizeHref,
  stripLocalePrefix,
  withLocalePrefix,
} from "../../app/i18n/routing";
import { pageMetadataFor } from "../seo-pages";
import { buildStaticSitemapXml } from "../sitemap-build";

const BROWSER_UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36";
const GOOGLEBOT_UA =
  "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";

function request(
  path: string,
  init: { cookie?: string; acceptLanguage?: string; userAgent?: string } = {},
) {
  const headers = new Headers({ "user-agent": init.userAgent ?? BROWSER_UA });
  if (init.cookie) headers.set("cookie", init.cookie);
  if (init.acceptLanguage) headers.set("accept-language", init.acceptLanguage);
  return new NextRequest(new URL(path, "https://boxmag.test"), { headers });
}

/** Header the proxy forwards to the server render (`x-middleware-request-*`). */
function forwardedLanguage(response: Response): string | null {
  return response.headers.get(`x-middleware-request-${LANGUAGE_HEADER}`);
}

describe("routing helpers (INV-I18N-URL)", () => {
  it("adds and strips the language prefix", () => {
    expect(withLocalePrefix("/about", "ro")).toBe("/ro/about");
    expect(withLocalePrefix("/", "de")).toBe("/de");
    expect(withLocalePrefix("/ro/about", "en")).toBe("/about");
    expect(stripLocalePrefix("/ro")).toBe("/");
    expect(stripLocalePrefix("/rocket")).toBe("/rocket");
  });

  it("localizes internal hrefs only", () => {
    expect(localizeHref("/shop?boxTypeId=3#top", "ro")).toBe("/ro/shop?boxTypeId=3#top");
    expect(localizeHref("/", "de")).toBe("/de");
    expect(localizeHref("/admin/orders", "ro")).toBe("/admin/orders");
    expect(localizeHref("/api/contact", "ro")).toBe("/api/contact");
    expect(localizeHref("/pictures/a.png", "ro")).toBe("/pictures/a.png");
    expect(localizeHref("https://stripe.com/x", "ro")).toBe("https://stripe.com/x");
    expect(localizeHref("//cdn.test/x", "ro")).toBe("//cdn.test/x");
    expect(localizeHref("#orders", "ro")).toBe("#orders");
    expect(localizeHref("/ro/shop", "de")).toBe("/de/shop");
  });

  it("picks the best site language from Accept-Language", () => {
    expect(languageFromAcceptLanguage("ro-RO,ro;q=0.9,en;q=0.8")).toBe("ro");
    expect(languageFromAcceptLanguage("en-US,en;q=0.9,ro;q=0.8")).toBe("en");
    expect(languageFromAcceptLanguage("fr-FR,de;q=0.7")).toBe("de");
    expect(languageFromAcceptLanguage("fr-FR")).toBeNull();
    expect(languageFromAcceptLanguage(null)).toBeNull();
  });
});

describe("proxy language routing (INV-I18N-URL)", () => {
  it("serves /ro/* by rewrite, keeping the URL, with the language forwarded", async () => {
    const response = await proxy(request("/ro/about"));
    expect(response.status).toBe(200);
    expect(response.headers.get("x-middleware-rewrite")).toBe("https://boxmag.test/about");
    expect(forwardedLanguage(response)).toBe("ro");
    expect(response.cookies.get(LANGUAGE_COOKIE)?.value).toBe("ro");
  });

  it("keeps the language when Next runs the proxy again for the rewrite destination", async () => {
    const first = await proxy(request("/ro/about", { cookie: `${LANGUAGE_COOKIE}=en` }));

    // Second pass: the rewritten path, with the request headers the first pass set.
    const second = request("/about", { cookie: `${LANGUAGE_COOKIE}=en` });
    for (const name of (first.headers.get("x-middleware-override-headers") ?? "").split(",")) {
      const value = first.headers.get(`x-middleware-request-${name}`);
      if (name && value !== null) second.headers.set(name, value);
    }
    const response = await proxy(second);

    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("x-middleware-override-headers")).toBeNull();
    expect(response.cookies.get(LANGUAGE_COOKIE)).toBeUndefined();
  });

  it("rewrites to the plain-HTTP origin behind an HTTPS proxy (nginx)", async () => {
    const headers = new Headers({ "user-agent": BROWSER_UA, "x-forwarded-proto": "https" });
    const behindNginx = new NextRequest("https://boxmag.test/ro/shop", { headers });
    const response = await proxy(behindNginx);
    expect(response.headers.get("x-middleware-rewrite")).toBe("http://boxmag.test/shop");
  });

  it("serves /de as the German home page", async () => {
    const response = await proxy(request("/de"));
    expect(response.headers.get("x-middleware-rewrite")).toBe("https://boxmag.test/");
    expect(forwardedLanguage(response)).toBe("de");
  });

  it("serves unprefixed URLs in English to crawlers, whatever Accept-Language says", async () => {
    const response = await proxy(
      request("/about", { userAgent: GOOGLEBOT_UA, acceptLanguage: "ro-RO" }),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(forwardedLanguage(response)).toBe("en");
  });

  it("does not trust a language header sent by the client", async () => {
    const spoofed = request("/about", { userAgent: GOOGLEBOT_UA });
    spoofed.headers.set(LANGUAGE_HEADER, "de");
    spoofed.headers.set("x-boxmag-language-token", "guess");
    const response = await proxy(spoofed);
    expect(forwardedLanguage(response)).toBe("en");
  });

  it("redirects an unprefixed URL to the saved language, keeping the query", async () => {
    const response = await proxy(
      request("/checkout/success?session_id=cs_1", { cookie: `${LANGUAGE_COOKIE}=ro` }),
    );
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "https://boxmag.test/ro/checkout/success?session_id=cs_1",
    );
  });

  it("keeps English for a visitor who chose English", async () => {
    const response = await proxy(
      request("/shop", { cookie: `${LANGUAGE_COOKIE}=en`, acceptLanguage: "ro-RO" }),
    );
    expect(response.headers.get("location")).toBeNull();
    expect(forwardedLanguage(response)).toBe("en");
  });

  it("sends a first-time Romanian browser to /ro", async () => {
    const response = await proxy(request("/", { acceptLanguage: "ro-RO,ro;q=0.9" }));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://boxmag.test/ro");
  });

  it("never serves the admin under a language prefix (no auth bypass)", async () => {
    const response = await proxy(request("/ro/admin/orders"));
    expect(response.status).toBe(308);
    expect(response.headers.get("location")).toBe("https://boxmag.test/admin/orders");
    expect(response.headers.get("x-middleware-rewrite")).toBeNull();
  });

  it("does not redirect the admin to a language prefix", async () => {
    const response = await proxy(request("/admin/login", { cookie: `${LANGUAGE_COOKIE}=ro` }));
    expect(response.headers.get("location") ?? "").not.toContain("/ro/");
  });
});

describe("localized metadata (INV-I18N-URL)", () => {
  it("gives each language its own title, canonical and hreflang set", () => {
    const ro = pageMetadataFor("about", "ro");
    expect(ro.title).toBe("Despre noi — producător de ambalaje din carton ondulat");
    expect(String(ro.alternates?.canonical)).toMatch(/\/ro\/about$/);

    const languages = ro.alternates?.languages as Record<string, string>;
    expect(languages.en).toMatch(/[^/]\/about$/);
    expect(languages["ro-RO"]).toMatch(/\/ro\/about$/);
    expect(languages.de).toMatch(/\/de\/about$/);
    expect(languages["x-default"]).toBe(languages.en);

    expect(String(pageMetadataFor("home", "de").alternates?.canonical)).toMatch(/\/de$/);
  });

  it("lists every language version in the sitemap with hreflang links", () => {
    const xml = buildStaticSitemapXml();
    expect(xml).toMatch(/<loc>[^<]*\/ro\/about<\/loc>/);
    expect(xml).toMatch(/<loc>[^<]*\/de\/about<\/loc>/);
    expect(xml).toContain('hreflang="ro-RO"');
    expect(xml).toContain('hreflang="x-default"');
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
  });
});
