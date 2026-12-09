import { StrictMode } from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CurrencyProvider, useCurrency } from "./currency-context";

const STORAGE_KEY = "boxmag.currency";

function CurrencyProbe() {
  const { currency, setCurrency } = useCurrency();
  return (
    <>
      <span data-testid="currency">{currency}</span>
      <button type="button" onClick={() => setCurrency("eur")}>
        eur
      </button>
    </>
  );
}

function renderInStrictMode() {
  return render(
    <StrictMode>
      <CurrencyProvider>
        <CurrencyProbe />
      </CurrencyProvider>
    </StrictMode>,
  );
}

describe("CurrencyProvider", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ ok: false }), { status: 503 })),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("keeps the saved RON choice across a page load under Strict Mode", async () => {
    localStorage.setItem(STORAGE_KEY, "ron");

    renderInStrictMode();

    await waitFor(() => expect(screen.getByTestId("currency")).toHaveTextContent("ron"));
    expect(localStorage.getItem(STORAGE_KEY)).toBe("ron");
  });

  it("saves the currency the user picks", async () => {
    localStorage.setItem(STORAGE_KEY, "ron");
    renderInStrictMode();
    await waitFor(() => expect(screen.getByTestId("currency")).toHaveTextContent("ron"));

    await act(async () => {
      screen.getByRole("button", { name: "eur" }).click();
    });

    expect(screen.getByTestId("currency")).toHaveTextContent("eur");
    expect(localStorage.getItem(STORAGE_KEY)).toBe("eur");
  });
});
