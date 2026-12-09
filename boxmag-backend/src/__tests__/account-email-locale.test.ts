import { describe, expect, it } from "vitest";
import {
  localizedFrontendUrl,
  resolveAccountEmailLocale,
} from "../services/account-email-locale";
import { env } from "../config/env";

describe("account email locale", () => {
  it("defaults to English and accepts ro / de", () => {
    expect(resolveAccountEmailLocale(undefined)).toBe("en");
    expect(resolveAccountEmailLocale("fr")).toBe("en");
    expect(resolveAccountEmailLocale("RO")).toBe("ro");
    expect(resolveAccountEmailLocale("de-AT")).toBe("de");
  });

  it("builds unprefixed English and prefixed ro/de links (INV-I18N-URL)", () => {
    const base = env.frontendBaseUrl.replace(/\/$/, "");
    expect(localizedFrontendUrl("/verify-email", "en")).toBe(`${base}/verify-email`);
    expect(localizedFrontendUrl("/verify-email", "ro")).toBe(`${base}/ro/verify-email`);
    expect(localizedFrontendUrl("/reset-password", "de")).toBe(`${base}/de/reset-password`);
  });
});
