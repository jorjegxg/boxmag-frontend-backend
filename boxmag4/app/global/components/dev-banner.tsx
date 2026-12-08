"use client";

import { usePathname } from "@/app/i18n/navigation";
import { useLanguage } from "../../i18n/language-context";

/** Notice shown at the very top of the home page while the site is still in development. */
export function DevBanner() {
  const pathname = usePathname();
  const { t } = useLanguage();

  if (pathname !== "/") return null;

  return (
    <div
      role="status"
      className="w-full bg-my-yellow px-4 py-2 text-center text-sm font-medium text-black"
    >
      {t("devBanner.message")}
    </div>
  );
}
