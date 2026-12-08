"use client";

import NextLink from "next/link";
import {
  usePathname as useNextPathname,
  useRouter as useNextRouter,
} from "next/navigation";
import { forwardRef, useMemo, type ComponentProps } from "react";
import { useLanguage } from "./language-context";
import { localizeHref, stripLocalePrefix } from "./routing";
import type { Language } from "./translations";

/**
 * Language-aware drop-ins for `next/link` and `next/navigation` (INV-I18N-URL).
 * Internal hrefs get the current language prefix, so a page under `/ro/*`
 * links to `/ro/*` pages in the server HTML too (what crawlers follow).
 * Admin, API and file paths are left as they are.
 */

type Href = ComponentProps<typeof NextLink>["href"];

function localizeLinkHref(href: Href, language: Language): Href {
  if (typeof href === "string") return localizeHref(href, language);
  if (href && typeof href.pathname === "string") {
    return { ...href, pathname: localizeHref(href.pathname, language) };
  }
  return href;
}

const Link = forwardRef<HTMLAnchorElement, ComponentProps<typeof NextLink>>(
  function Link({ href, ...props }, ref) {
    const { language } = useLanguage();
    return (
      <NextLink ref={ref} href={localizeLinkHref(href, language)} {...props} />
    );
  },
);

export default Link;
export { Link };

/** `useRouter()` whose `push`, `replace` and `prefetch` keep the current language prefix. */
export function useRouter(): ReturnType<typeof useNextRouter> {
  const router = useNextRouter();
  const { language } = useLanguage();

  return useMemo(
    () => ({
      ...router,
      push: (href, options) => router.push(localizeHref(href, language), options),
      replace: (href, options) =>
        router.replace(localizeHref(href, language), options),
      prefetch: (href, options) =>
        router.prefetch(localizeHref(href, language), options),
    }),
    [router, language],
  );
}

/** Current pathname without the language prefix ("/ro/shop" → "/shop"). */
export function usePathname(): string {
  const pathname = useNextPathname();
  return stripLocalePrefix(pathname ?? "/");
}
