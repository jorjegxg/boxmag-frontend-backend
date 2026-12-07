import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbSchema, itemListSchema } from "@/lib/schema";
import { getSitemapBackendBaseUrl } from "@/lib/site-url";
import { JsonLd } from "../global/components/json-ld";
import { loadShopCatalog, shopCardHref, type ShopCatalog } from "./catalog";
import ShopClient from "./page-client";

const FETCH_TIMEOUT_MS = 8_000;
const REVALIDATE_SECONDS = 3600;

export const metadata: Metadata = buildMetadata({
  title: "Shop Corrugated Boxes — Stock Sizes & Prices",
  description:
    "Browse Boxmag's catalogue of corrugated cardboard boxes. Internal dimensions, cardboard quality and tiered pricing from 100 pcs upwards.",
  path: "/shop",
});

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
  const catalog = await loadCatalog();

  const typesWithProducts = new Set(catalog?.products.map((p) => p.boxTypeId));
  const listItems = (catalog?.boxTypes ?? []).flatMap((type) => {
    const path = shopCardHref(type.key);
    return path && typesWithProducts.has(type.id) ? [{ name: type.title, path }] : [];
  });

  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Shop", path: "/shop" },
          ]),
          ...(listItems.length > 0 ? [itemListSchema(listItems)] : []),
        ]}
      />
      <ShopClient initialCatalog={catalog} />
    </>
  );
}
