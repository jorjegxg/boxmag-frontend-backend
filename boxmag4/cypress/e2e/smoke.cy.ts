/**
 * Smoke subset for CI workflow_dispatch — home + URL-based language.
 * INV-I18N-URL
 */

describe("Smoke", () => {
  it("loads home hero CTA", () => {
    cy.visit("/");
    cy.get("body").should("be.visible");
    cy.contains(/GET STARTED|Începe|Loslegen/i).should("exist");
  });

  it("serves /ro/about in Romanian and remembers the language", () => {
    cy.visit("/ro/about");
    cy.location("pathname").should("eq", "/ro/about");
    cy.get("html").should("have.attr", "lang", "ro");
    cy.getCookie("boxmag.language").should("have.property", "value", "ro");
  });
});
