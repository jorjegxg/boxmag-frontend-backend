import { describe, expect, it } from "vitest";
import { grossTotalFromNet } from "../price-tiers";

describe("grossTotalFromNet", () => {
  it("matches the checkout total (VAT on the net total, not per unit)", () => {
    // 100 pcs at €1.01 net: checkout shows €101.00 + €21.21 VAT.
    expect(grossTotalFromNet(1.01 * 100, 21)).toBe(122.21);
  });

  it("rounds VAT to cents", () => {
    expect(grossTotalFromNet(0.78 * 1400, 21)).toBe(1321.32);
    expect(grossTotalFromNet(0, 21)).toBe(0);
  });
});
