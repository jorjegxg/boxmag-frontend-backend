import { describe, expect, it } from "vitest";
import { LANGUAGES } from "@/app/i18n/routing";
import { PAGE_SEO, type PageSeoKey } from "../seo-pages";
import ro from "@/app/i18n/locales/ro.json";
import de from "@/app/i18n/locales/de.json";
import { PAGE_TITLE_MAX, TITLE_BRAND_SUFFIX, productSeoTitle } from "../seo";

describe("page titles fit Google's results", () => {
  // The home page is in the root layout's own segment, so the "| Boxmag"
  // template does not apply to it; every other page gets the suffix.
  const pages = (Object.keys(PAGE_SEO) as PageSeoKey[]).filter((key) => key !== "home");

  it.each(LANGUAGES)("keeps every %s title within 60 chars including the brand", (language) => {
    for (const key of pages) {
      const full = `${PAGE_SEO[key].text[language].title}${TITLE_BRAND_SUFFIX}`;
      expect(full.length, `${key} (${language}): ${full}`).toBeLessThanOrEqual(60);
    }
  });

  it("keeps the home title within 60 chars", () => {
    for (const language of LANGUAGES) {
      expect(PAGE_SEO.home.text[language].title.length).toBeLessThanOrEqual(60);
    }
  });
});

describe("productSeoTitle", () => {
  it("adds the material in Romanian without repeating 'cutii'", () => {
    expect(productSeoTitle("Cutii pizza", "ro")).toBe("Cutii pizza din carton ondulat");
    expect(productSeoTitle("Cutii clasice (Fefco 201)", "ro")).toBe(
      "Cutii clasice (Fefco 201) din carton ondulat",
    );
  });

  it("does not call an envelope a box", () => {
    expect(productSeoTitle("Plicuri de expediție", "ro")).toBe(
      "Plicuri de expediție din carton ondulat",
    );
    expect(productSeoTitle("Corrugated cardboard envelope", "en")).toBe(
      "Corrugated cardboard envelope",
    );
  });

  it("leaves the name alone when it already names the material", () => {
    expect(productSeoTitle("Cutii de carton pliate", "ro")).toBe("Cutii de carton pliate");
  });

  it("keeps a long name whole instead of overflowing next to the brand", () => {
    const name = "Cutii de expediere cu autoadeziv (Fefco 427)";
    expect(productSeoTitle(name, "ro")).toBe(name);
    expect(productSeoTitle(name, "ro").length).toBeLessThanOrEqual(PAGE_TITLE_MAX);
  });

  it("adds the material in English and German", () => {
    expect(productSeoTitle("Pizza Box", "en")).toBe("Pizza Box — Corrugated Boxes");
    // "Karton" is the box, not the material.
    expect(productSeoTitle("Pizzakartons", "de")).toBe("Pizzakartons aus Wellpappe");
    expect(productSeoTitle("Versandtaschen aus Wellpappe", "de")).toBe(
      "Versandtaschen aus Wellpappe",
    );
  });

  it("gives every translated box type a title that fits next to the brand", () => {
    for (const [language, messages] of [["ro", ro], ["de", de]] as const) {
      for (const [key, name] of Object.entries(messages as Record<string, string>)) {
        if (!key.startsWith("boxTypes.")) continue;
        const title = productSeoTitle(name, language);
        expect(title.length, `${language} ${key}: ${title}`).toBeLessThanOrEqual(PAGE_TITLE_MAX);
      }
    }
  });
});
