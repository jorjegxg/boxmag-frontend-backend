import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buildMetadata } from "@/lib/seo";
import { getRequestLanguage, tServer } from "@/lib/i18n-server";
import { withLocalePrefix } from "@/app/i18n/routing";
import type { Language } from "@/app/i18n/translations";
import { breadcrumbSchema, productSchema } from "@/lib/schema";
import { getShopPriceTiers } from "@/app/constants/price-tiers";
import { normalizeImageUrl } from "@/app/utils/normalize-image-url";
import { getSitemapBackendBaseUrl } from "@/lib/site-url";
import type { PriceTier } from "@/app/types/product";
import { JsonLd } from "../../global/components/json-ld";
import ProductByKeyClient from "./page-client";

const FETCH_TIMEOUT_MS = 8_000;
// Admin edits (prices, new or hidden box types) go straight to the backend, so
// nothing tells Next to refresh: keep the cached catalog short-lived, or the
// page shows old prices / 404s a new type while the cart uses the fresh ones.
const REVALIDATE_SECONDS = 60;

type BoxTypeApi = {
  id: number;
  key: string;
  title: string;
  isActive: boolean;
  images?: Array<{ url: string; altText: string | null; isPrimary: boolean }>;
};

type BoxTypeProductApi = {
  itemNo: string;
  productName: string;
  prices?: PriceTier[];
};

type ResolvedBoxType = {
  boxType: BoxTypeApi;
  products: BoxTypeProductApi[];
};

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

/**
 * There is no by-key endpoint on the backend, so resolve the key from the list
 * the same way the client page does (`page-client.tsx`).
 * `null` = backend unreachable (let the client page retry); `"not-found"` =
 * catalog loaded and no active box type has this key (real 404).
 */
async function resolveBoxType(
  key: string,
): Promise<ResolvedBoxType | "not-found" | null> {
  const backendBaseUrl = getSitemapBackendBaseUrl();

  const listPayload = await fetchJson<{ ok?: boolean; data?: BoxTypeApi[] }>(
    `${backendBaseUrl}/api/box-types`,
  );
  if (listPayload?.ok !== true || !Array.isArray(listPayload.data)) return null;

  const decodedKey = decodeURIComponent(key);
  const boxType = listPayload.data.find(
    (candidate) => candidate.key === decodedKey && candidate.isActive,
  );
  if (!boxType) return "not-found";

  const productsPayload = await fetchJson<{
    ok?: boolean;
    data?: BoxTypeProductApi[];
  }>(`${backendBaseUrl}/api/box-types/${boxType.id}/products`);

  return {
    boxType,
    products:
      productsPayload?.ok === true && Array.isArray(productsPayload.data)
        ? productsPayload.data
        : [],
  };
}

/** Box type name in the page language (`boxTypes.<key>` in locales), else the DB title. */
function localizedTitle(boxType: BoxTypeApi, language: Language): string {
  const translationKey = `boxTypes.${boxType.key}`;
  const translated = tServer(language, translationKey);
  return translated === translationKey ? boxType.title : translated;
}

/** Drops trailing sentences until the text fits Google's ~160-char snippet. */
function fitDescription(text: string, max = 160): string {
  let result = text;
  while (result.length > max) {
    const cut = result.lastIndexOf(". ", result.length - 2);
    if (cut <= 0) break;
    result = result.slice(0, cut + 1);
  }
  return result;
}

function describe(
  title: string,
  products: BoxTypeProductApi[],
  language: Language,
): string {
  return fitDescription(describeFull(title, products, language));
}

function describeFull(
  title: string,
  products: BoxTypeProductApi[],
  language: Language,
): string {
  const sizes = products.length;

  if (language === "ro") {
    const sizeText =
      sizes > 0
        ? `${sizes} ${sizes === 1 ? "dimensiune" : "dimensiuni"} pe stoc`
        : "dimensiuni pe stoc";
    return `${title} din carton ondulat — ${sizeText}, prețuri pe praguri de la 100 buc. și livrare în toată Europa. Comandă online de la Boxmag.`;
  }

  if (language === "de") {
    const sizeText =
      sizes > 0
        ? `${sizes} ${sizes === 1 ? "Lagergröße" : "Lagergrößen"}`
        : "Lagergrößen";
    return `${title} aus Wellpappe — ${sizeText}, Staffelpreise ab 100 Stück und Lieferung in ganz Europa. Jetzt online bei Boxmag bestellen.`;
  }

  const sizeText =
    sizes > 0 ? `${sizes} stock ${sizes === 1 ? "size" : "sizes"}` : "stock sizes";
  return `${title} in corrugated cardboard — ${sizeText}, tiered pricing from 100 pcs and delivery across Europe. Order online from Boxmag.`;
}

const FALLBACK_TEXT: Record<Language, { title: string; description: string; suffix: string }> = {
  en: {
    title: "Corrugated Box",
    description:
      "Corrugated cardboard boxes from Boxmag — stock sizes, tiered pricing and delivery across Europe.",
    suffix: "Corrugated Boxes",
  },
  ro: {
    title: "Cutie din carton ondulat",
    description:
      "Cutii din carton ondulat de la Boxmag — dimensiuni standard, prețuri pe praguri de cantitate și livrare în toată Europa.",
    suffix: "cutii din carton ondulat",
  },
  de: {
    title: "Wellpappkarton",
    description:
      "Wellpappkartons von Boxmag — Standardgrößen, Staffelpreise und Lieferung in ganz Europa.",
    suffix: "Wellpappkartons",
  },
};

/** Lowest and highest unit price without tax, across every size of this box type. */
function priceRange(products: BoxTypeProductApi[]): {
  low?: number;
  high?: number;
} {
  const unitPrices = products.flatMap((product) =>
    getShopPriceTiers(product.prices ?? []).map((tier) => tier.withoutTax),
  );
  const positive = unitPrices.filter((price) => price > 0);
  if (positive.length === 0) return {};

  return { low: Math.min(...positive), high: Math.max(...positive) };
}

function productImages(boxType: BoxTypeApi): string[] {
  const backendBaseUrl = getSitemapBackendBaseUrl();

  const urls = (boxType.images ?? [])
    .map((image) => normalizeImageUrl(backendBaseUrl, image.url ?? ""))
    .filter((url) => url.startsWith("http"));

  return [...new Set(urls)];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ key: string }>;
}): Promise<Metadata> {
  const { key } = await params;
  const [resolved, language] = await Promise.all([
    resolveBoxType(key),
    getRequestLanguage(),
  ]);
  const path = `/products/${encodeURIComponent(decodeURIComponent(key))}`;
  const fallback = FALLBACK_TEXT[language];

  if (!resolved || resolved === "not-found") {
    return buildMetadata({
      title: fallback.title,
      description: fallback.description,
      path,
      language,
    });
  }

  const { boxType, products } = resolved;
  const title = localizedTitle(boxType, language);

  // Long (Romanian/German) names would get cut mid-suffix; keep the name whole.
  const fullTitle = `${title} — ${fallback.suffix}`;

  return buildMetadata({
    title: fullTitle.length <= 60 ? fullTitle : title,
    description: describe(title, products, language),
    path,
    image: productImages(boxType)[0],
    language,
  });
}

export default async function ProductByKeyPage({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const { key } = await params;
  const [resolved, language] = await Promise.all([
    resolveBoxType(key),
    getRequestLanguage(),
  ]);
  const path = `/products/${encodeURIComponent(decodeURIComponent(key))}`;
  const localizedPath = withLocalePrefix(path, language);

  if (resolved === "not-found") notFound();
  if (!resolved) {
    return <ProductByKeyClient />;
  }

  const { boxType, products } = resolved;
  const { low, high } = priceRange(products);
  const title = localizedTitle(boxType, language);

  return (
    <>
      <JsonLd
        data={[
          productSchema({
            name: title,
            description: describe(title, products, language),
            path: localizedPath,
            images: productImages(boxType),
            lowPriceEur: low,
            highPriceEur: high,
            sku: products[0]?.itemNo,
          }),
          breadcrumbSchema([
            { name: tServer(language, "common.home"), path: withLocalePrefix("/", language) },
            { name: tServer(language, "footer.shop"), path: withLocalePrefix("/shop", language) },
            { name: title, path: localizedPath },
          ]),
        ]}
      />
      <ProductByKeyClient initialTitle={boxType.title} />
    </>
  );
}
