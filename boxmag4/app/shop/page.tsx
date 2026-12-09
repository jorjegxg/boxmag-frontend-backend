import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo-pages";
import { breadcrumbSchema, itemListSchema } from "@/lib/schema";
import { getSitemapBackendBaseUrl } from "@/lib/site-url";
import { getRequestLanguage, tServer } from "@/lib/i18n-server";
import { withLocalePrefix } from "@/app/i18n/routing";
import { JsonLd } from "../global/components/json-ld";
import { loadShopCatalog, shopCardHref, type ShopCatalog } from "./catalog";
import ShopClient from "./page-client";

const FETCH_TIMEOUT_MS = 8_000;
// Admin edits (prices, new or hidden box types) go straight to the backend, so
// nothing tells Next to refresh: keep the cached catalog short-lived, or the
// page shows old prices / 404s a new type while the cart uses the fresh ones.
const REVALIDATE_SECONDS = 60;

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("shop");
}

/** `null` = backend unreachable; the client page then loads the catalog itself. */
async function loadCatalog(): Promise<ShopCatalog | null> {
  try {
    return await loadShopCatalog(getSitemapBackendBaseUrl(), {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      next: { revalidate: REVALIDATE_SECONDS },
    });
  } catch {
    return null;
  }
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Reading searchParams renders the page per request, so the cards (which
  // depend on ?boxTypeId= via useSearchParams) are in the server HTML.
  await searchParams;
  const [catalog, language] = await Promise.all([
    loadCatalog(),
    getRequestLanguage(),
  ]);

  const typesWithProducts = new Set(catalog?.products.map((p) => p.boxTypeId));
  const listItems = (catalog?.boxTypes ?? []).flatMap((type) => {
    const path = shopCardHref(type.key);
    return path && typesWithProducts.has(type.id)
      ? [{ name: type.title, path: withLocalePrefix(path, language) }]
      : [];
  });

  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema([
            { name: tServer(language, "common.home"), path: withLocalePrefix("/", language) },
            { name: tServer(language, "footer.shop"), path: withLocalePrefix("/shop", language) },
          ]),
          ...(listItems.length > 0 ? [itemListSchema(listItems)] : []),
        ]}
      />
      <ShopClient initialCatalog={catalog} />
    </>
  );
}
