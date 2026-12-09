import { StrictMode } from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("token=single-use-token"),
}));
vi.mock("@/app/i18n/navigation", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));
vi.mock("../i18n/language-context", () => {
  const t = (key: string) => key;
  return { useLanguage: () => ({ t, language: "en", setLanguage: () => {} }) };
});
vi.mock("../global/components/b2b", () => ({ B2b: () => null }));
vi.mock("../global/components/services-section", () => ({ ServicesSection: () => null }));
vi.mock("../global/components/have-a-question", () => ({ HaveAQuestion: () => null }));
vi.mock("../global/components/newsletter-subscribe", () => ({
  NewsletterSubscribe: () => null,
}));

import VerifyEmailPage from "./page";

describe("/verify-email", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("sends the single-use token once under Strict Mode and shows success", async () => {
    // The backend accepts the token once; any second request would fail.
    let calls = 0;
    const fetchMock = vi.fn(async () => {
      calls += 1;
      return new Response("<h1>ok</h1>", { status: calls === 1 ? 200 : 400 });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <StrictMode>
        <VerifyEmailPage />
      </StrictMode>,
    );

    await waitFor(() =>
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
        "verifyEmail.successTitle",
      ),
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
