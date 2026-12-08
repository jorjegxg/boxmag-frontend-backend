"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
} from "react";
import { LANGUAGE_COOKIE, withLocalePrefix } from "./routing";
import type { Language } from "./translations";
import { translations } from "./translations";
import { siteEmails } from "../../lib/site-emails";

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

type LanguageContextType = {
  /** Language of the current URL (`/ro/*`, `/de/*`, unprefixed = English). */
  language: Language;
  /** Switches language by loading the same page under the other prefix. */
  setLanguage: (language: Language) => void;
  t: (key: string) => string;
};

const LanguageContext = createContext<LanguageContextType | null>(null);

const STORAGE_KEY = LANGUAGE_COOKIE;

function saveLanguage(language: Language) {
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // storage blocked: the cookie below still carries the choice
  }
  document.cookie = `${LANGUAGE_COOKIE}=${language}; path=/; max-age=31536000; samesite=lax`;
}

export function LanguageProvider({
  children,
  initialLanguage = "en",
}: {
  children: React.ReactNode;
  initialLanguage?: Language;
}) {
  // The URL decides the language (INV-I18N-URL). The server reads it from the
  // prefix, and switching language is a full navigation, so it never changes
  // while this provider is mounted.
  const language = initialLanguage;

  useEffect(() => {
    document.documentElement.lang = language;
    saveLanguage(language);
    // Lets e2e tests wait for React before interacting (pre-hydration input is lost).
    document.documentElement.dataset.hydrated = "true";
  }, [language]);

  const setLanguage = useCallback(
    (next: Language) => {
      if (next === language) return;
      // Save first: the proxy redirects unprefixed URLs to the saved language.
      saveLanguage(next);
      const { pathname, search, hash } = window.location;
      // A full load on purpose: the root layout (html lang, header, metadata)
      // must render again for the new language, which a soft push skips.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(
        `${withLocalePrefix(pathname, next)}${search}${hash}`,
      );
    },
    [language],
  );

  const value = useMemo<LanguageContextType>(
    () => ({
      language,
      setLanguage,
      t: (key: string) =>
        interpolateEmails(
          translations[language][key] ?? translations.en[key] ?? key,
        ),
    }),
    [language, setLanguage],
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return context;
}
