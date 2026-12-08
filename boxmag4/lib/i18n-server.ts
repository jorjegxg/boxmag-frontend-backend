import { cookies, headers } from "next/headers";
import type { Language } from "@/app/i18n/translations";
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_COOKIE,
  LANGUAGE_HEADER,
  isLanguage,
} from "@/app/i18n/routing";
import { translations } from "@/app/i18n/translations";
import { siteEmails } from "./site-emails";

const emailPlaceholders: Record<string, string> = {
  infoEmail: siteEmails.info,
  b2bEmail: siteEmails.b2b,
  ordersEmail: siteEmails.orders,
};

function interpolateEmails(text: string): string {
  return text.replace(/\{\{(\w+)\}\}/g, (match, name: string) =>
    emailPlaceholders[name] ?? match,
  );
}

export function getServerLanguage(value: string | undefined): Language {
  return isLanguage(value) ? value : DEFAULT_LANGUAGE;
}

/**
 * Language of the current request. Public pages get it from the URL prefix
 * (`proxy.ts` sets `LANGUAGE_HEADER`); unlocalized routes such as /admin fall
 * back to the saved language cookie.
 */
export async function getRequestLanguage(): Promise<Language> {
  const headerStore = await headers();
  const fromUrl = headerStore.get(LANGUAGE_HEADER);
  if (isLanguage(fromUrl)) return fromUrl;
  const cookieStore = await cookies();
  return getServerLanguage(cookieStore.get(LANGUAGE_COOKIE)?.value);
}

export function tServer(language: Language, key: string): string {
  const text =
    translations[language][key] ?? translations.en[key] ?? key;
  return interpolateEmails(text);
}
