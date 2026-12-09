/**
 * E2E tests – /shop
 *
 * /shop is rendered on the server from the real catalog, so these specs use
 * the box types and products of `reset_and_seed.sql` (the database is reset
 * before the run). Seeded prices are randomised per reset and the server
 * caches the catalog briefly, so specs read prices from the page instead of
 * hard-coding them.
 *
 * Acoperă:
 * - cardurile sunt în HTML-ul de pe server (fără stare de încărcare în browser)
 * - categorii + un card per tip de cutie (nu per dimensiune)
 * - filtrare pe boxTypeId (query param); boxTypeId necunoscut = toate tipurile
 * - add to cart (persist în localStorage / zustand persist)
 * - linkurile cardurilor duc la URL-ul canonic al produsului
 */

const MULTI_SIZE_CARD = "BoxFix, E-commerce Boxes Fefco 703"; // 16 seeded sizes
const MULTI_SIZE_KEY = "boxfix-fefco-703-b-wave";
const SINGLE_SIZE_CARD = "Flaps Box - Fefco 201";
const SINGLE_SIZE_KEY = "flaps-box-fefco-201";
const SINGLE_SIZE_ITEM = "F201-D1";
const PIZZA_CARD = "Pizza Box";
const PIZZA_ITEM = "PIZZA-D1";
const ENVELOPE_CARD = "Corrugated cardboard envelope";
const ENVELOPE_TYPE_ID = 9;

const SEEDED_CARDS = [
  MULTI_SIZE_CARD,
  SINGLE_SIZE_CARD,
  "Shipping Box With Tape And Tear Strip - Fefco 427",
  "Shipping Box - Fefco 427",
  "Footwear shipping box - Boxfix",
  "Flat Box",
  PIZZA_CARD,
  "Height Adjustable Shipping Box - Fefco 710",
  ENVELOPE_CARD,
];

type CartItem = { itemNo: string; name: string; quantity: number; unitPrice: number };

const cartItems = (win: Window): CartItem[] => {
  const raw = win.localStorage.getItem("boxmag.cart");
  if (!raw) return [];
  const parsed = JSON.parse(raw) as { state?: { items?: CartItem[] } };
  return parsed.state?.items ?? [];
};

/** The card whose title is exactly `title` ("Pizza Box" must not match a longer title). */
const card = (title: string) => cy.get(`article h2[title="${title}"]`).closest("article");

const visitShop = (path = "/shop", clearCart = false) => {
  cy.visit(path, {
    onBeforeLoad(win) {
      if (clearCart) win.localStorage.removeItem("boxmag.cart");
    },
  });
  cy.waitForHydration();
};

const formatEur = (amount: number) => `€ ${amount.toFixed(2)}`;

describe("/shop", () => {
  it("cardurile vin în HTML-ul de pe server, fără „Loading shop...”", () => {
    cy.request("/shop").then((response) => {
      expect(response.status).to.eq(200);
      expect(response.body).to.include(SINGLE_SIZE_CARD);
      expect(response.body).to.include(`Code: ${SINGLE_SIZE_ITEM}`);
      expect(response.body).not.to.include("Loading shop...");
    });
  });

  it("afișează categoriile active și un card per tip de cutie", () => {
    visitShop();

    cy.contains("a", "All").should("exist");
    for (const title of SEEDED_CARDS) {
      cy.contains("a", title).should("exist");
      cy.get(`article h2[title="${title}"]`).should("have.length", 1);
    }

    // one card per box type, not one per size (seed: 16 BoxFix sizes)
    card(MULTI_SIZE_CARD).within(() => {
      cy.contains("16 sizes available").should("exist");
      cy.contains(/from € \d+\.\d{2}/).should("exist");
      cy.contains("Choose size").should("exist");
      cy.contains("button", "Add to cart").should("not.exist");
    });
    card(SINGLE_SIZE_CARD).within(() => {
      cy.contains(`Code: ${SINGLE_SIZE_ITEM}`).should("exist");
      cy.contains("Size: 300 x 200 x 150 mm").should("exist");
      cy.contains("button", "Add to cart").should("exist");
    });
    cy.contains("BF10 BOXFIX").should("not.exist");
  });

  it("filtrează produsele când boxTypeId e setat în query", () => {
    visitShop(`/shop?boxTypeId=${ENVELOPE_TYPE_ID}`);

    cy.get("article").should("have.length", 1);
    card(ENVELOPE_CARD).should("contain.text", "5 sizes available");
    cy.contains("article", SINGLE_SIZE_CARD).should("not.exist");
  });

  it("boxTypeId necunoscut afișează toate tipurile", () => {
    visitShop("/shop?boxTypeId=999999");

    card(SINGLE_SIZE_CARD).should("exist");
    card(ENVELOPE_CARD).should("exist");
  });

  it("Add to cart adaugă produsul în localStorage (boxmag.cart)", () => {
    visitShop("/shop", true);

    card(SINGLE_SIZE_CARD).contains("button", "Add to cart").click();

    cy.window().should((win) => {
      const items = cartItems(win);
      expect(items.some((i) => i.itemNo === SINGLE_SIZE_ITEM && i.quantity >= 100)).to.eq(true);
    });
  });

  it("card cu o dimensiune: Add to cart nu navighează, click pe card duce la URL-ul canonic", () => {
    visitShop();

    // click pe add-to-cart nu schimbă URL (event.preventDefault/stopPropagation)
    card(SINGLE_SIZE_CARD).contains("button", "Add to cart").click();
    cy.location("pathname").should("eq", "/shop");

    card(SINGLE_SIZE_CARD).click();
    cy.location("pathname").should("eq", `/products/${SINGLE_SIZE_KEY}`);
    // the product page picks the only size itself, crawlers see the canonical URL
    cy.location("search").should("not.contain", "itemNo=");
  });

  it("card cu mai multe dimensiuni duce la /products/<key> fără itemNo (dimensiunea se alege pe PDP)", () => {
    visitShop();

    card(MULTI_SIZE_CARD).click();
    cy.location("pathname").should("eq", `/products/${MULTI_SIZE_KEY}`);
    cy.location("search").should("not.contain", "itemNo=");
  });
});

describe("/shop → /checkout (produse în coș)", () => {
  it("produsul adăugat în shop apare în pagina de checkout", () => {
    cy.mockCheckoutApis();
    visitShop("/shop", true);

    card(SINGLE_SIZE_CARD).contains("button", "Add to cart").click();
    cy.window()
      .should((win) => {
        expect(cartItems(win)).to.have.length(1);
      })
      .then((win) => {
        const [item] = cartItems(win);

        cy.visit("/checkout");
        cy.wait("@getShippingMethods");

        cy.contains("Cart is empty.").should("not.exist");
        cy.contains(SINGLE_SIZE_ITEM).should("exist");
        cy.contains(item!.name).should("exist");
        cy.contains(formatEur(item!.unitPrice * item!.quantity)).should("exist");
      });
  });

  it("mai multe produse adăugate în shop apar toate în checkout", () => {
    cy.mockCheckoutApis();
    visitShop("/shop", true);

    card(SINGLE_SIZE_CARD).contains("button", "Add to cart").click();
    card(PIZZA_CARD).contains("button", "Add to cart").click();
    cy.window()
      .should((win) => {
        expect(cartItems(win)).to.have.length(2);
      })
      .then((win) => {
        const items = cartItems(win);
        const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

        cy.visit("/checkout");
        cy.wait("@getShippingMethods");

        cy.contains(SINGLE_SIZE_ITEM).should("exist");
        cy.contains(PIZZA_ITEM).should("exist");
        for (const item of items) cy.contains(item.name).should("exist");
        // subtotal fără TVA, cum e în coș
        cy.contains(formatEur(subtotal)).should("exist");
      });
  });

  it("coșul gol în checkout după ce nu s-a adăugat nimic din shop", () => {
    cy.mockCheckoutApis();
    visitShop("/shop", true);

    cy.visit("/checkout");
    cy.wait("@getShippingMethods");
    cy.contains("Cart is empty.").should("exist");
  });
});
