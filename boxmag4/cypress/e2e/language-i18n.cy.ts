/**
 * E2E – Limbă i18n (EN / RO / DE)
 *
 * Docs: cypress/documentation/language-i18n.md
 *
 * Scenarii:
 * INV-I18N-URL — limba e în URL: EN fără prefix, RO pe /ro/*, DE pe /de/*.
 *  1. TopBar Selector → RO: URL-ul trece pe /ro, footer + checkout în RO
 *  2. /ro/about se servește în română (fără redirect) + cookie boxmag.language=ro
 *  3. /de/shop se servește în germană; linkurile interne păstrează /de
 *  4. Limba aleasă persistă după reload și pe URL-uri fără prefix
 */

const LANG_STORAGE = "boxmag.language";

const languageSelect = () =>
  cy.contains("span", /Language|Limba|Sprache/i).parent().find("select");

const visitEn = (path: string) => {
  cy.visit(path, {
    onBeforeLoad(win) {
      win.localStorage.setItem(LANG_STORAGE, "en");
      win.document.cookie = `${LANG_STORAGE}=en; path=/; max-age=31536000; samesite=lax`;
    },
  });
  cy.waitForHydration();
};

describe("Limbă i18n (EN / RO / DE)", () => {
  beforeEach(() => {
    cy.clearCookies();
    cy.clearLocalStorage();
  });

  it("switch TopBar la RO — stringuri UI cheie se schimbă (footer, checkout)", () => {
    visitEn("/");

    languageSelect().should("have.value", "EN");
    cy.contains("Store information").should("be.visible");
    cy.contains("Our company").should("be.visible");

    languageSelect().select("RO");

    cy.location("pathname").should("eq", "/ro");
    cy.waitForHydration();
    languageSelect().should("have.value", "RO");
    cy.contains("Limba").should("be.visible");
    cy.contains("Informații magazin").should("be.visible");
    cy.contains("Compania noastră").should("be.visible");

    cy.window().then((win) => {
      expect(win.localStorage.getItem(LANG_STORAGE)).to.eq("ro");
    });
    cy.getCookie(LANG_STORAGE).should("have.property", "value", "ro");

    // Unprefixed URL + saved RO → proxy redirects to /ro/checkout.
    cy.visitCheckoutLoggedOut();
    cy.location("pathname").should("eq", "/ro/checkout");
    cy.contains(/Coș de cumpărături|Sumar comandă/i).should("be.visible");
  });

  it("vizită /ro/about rămâne pe /ro/about, în română, și setează cookie boxmag.language", () => {
    cy.visit("/ro/about", {
      onBeforeLoad(win) {
        win.localStorage.removeItem(LANG_STORAGE);
      },
    });

    cy.location("pathname").should("eq", "/ro/about");
    cy.get("html").should("have.attr", "lang", "ro");
    cy.getCookie(LANG_STORAGE).should("have.property", "value", "ro");
    cy.contains(/Despre noi/i).should("be.visible");
    languageSelect().should("have.value", "RO");
  });

  it("vizită /de/shop rămâne pe /de/shop cu traduceri germane și linkuri /de", () => {
    cy.intercept("GET", "**/api/box-types*", {
      statusCode: 200,
      body: { ok: true, data: [] },
    }).as("boxTypes");

    cy.visit("/de/shop", {
      onBeforeLoad(win) {
        win.localStorage.removeItem(LANG_STORAGE);
      },
    });

    cy.location("pathname").should("eq", "/de/shop");
    cy.get("html").should("have.attr", "lang", "de");
    cy.get('footer a[href="/de/about"]').should("exist");
    cy.getCookie(LANG_STORAGE).should("have.property", "value", "de");
    cy.contains(/Verpackungen für E-Commerce|BoxFix Produkte|Sprache/i).should(
      "be.visible",
    );
    languageSelect().should("have.value", "DE");
  });

  it("limba persistă după reload", () => {
    visitEn("/");

    languageSelect().select("DE");
    cy.location("pathname").should("eq", "/de");
    cy.waitForHydration();
    languageSelect().should("have.value", "DE");
    cy.contains("Sprache").should("be.visible");
    cy.contains("Shop-Informationen").should("be.visible");

    cy.reload();
    cy.location("pathname").should("eq", "/de");

    languageSelect().should("have.value", "DE");
    cy.contains("Sprache").should("be.visible");
    cy.contains("Shop-Informationen").should("be.visible");
    cy.window().then((win) => {
      expect(win.localStorage.getItem(LANG_STORAGE)).to.eq("de");
    });
    cy.getCookie(LANG_STORAGE).should("have.property", "value", "de");

    // A typed unprefixed URL follows the saved choice.
    cy.visit("/about");
    cy.location("pathname").should("eq", "/de/about");
  });
});
