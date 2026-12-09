import { env } from "../config/env";

export type AccountEmailLocale = "en" | "ro" | "de";

/** Account emails follow the site language the customer used; English by default. */
export function resolveAccountEmailLocale(
  locale: string | null | undefined,
): AccountEmailLocale {
  const normalized = (locale ?? "").toLowerCase().slice(0, 2);
  if (normalized === "ro" || normalized === "de") return normalized;
  return "en";
}

/** Site path in the customer's language (INV-I18N-URL: English is unprefixed). */
export function localizedFrontendUrl(path: string, locale: AccountEmailLocale): string {
  const base = env.frontendBaseUrl.replace(/\/$/, "");
  return locale === "en" ? `${base}${path}` : `${base}/${locale}${path}`;
}
