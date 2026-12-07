"use client";

import Link from "@/app/i18n/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLanguage } from "../i18n/language-context";
import { boxTypeTitle } from "../i18n/box-type-title";
import { useCurrency } from "../currency/currency-context";
import { FaArrowRight, FaCheck, FaShoppingCart } from "react-icons/fa";
import { useCartStore } from "../stores/cart_store";
import { MIN_ORDER_QTY } from "../constants/order";
import { getMinOrderUnitPrice, getShopPriceTiers } from "../constants/price-tiers";
import { normalizeImageUrl } from "@/app/utils/normalize-image-url";
import { getBackendBaseUrl } from "../../lib/backend-url";
import {
  loadShopCatalog,
  shopCardHref,
  type ShopBoxType,
  type ShopCatalog,
  type ShopProduct,
} from "./catalog";

type BoxType = ShopBoxType;
type BoxTypeProduct = ShopProduct;

function resolvePrimaryImageUrl(
  baseUrl: string,
  images: Array<{ url: string; isPrimary: boolean }>,
): string {
  const primary = images.find((image) => image.isPrimary) ?? images[0];
  return normalizeImageUrl(baseUrl, primary?.url ?? "");
}

type ShopCard = {
  boxType: BoxType;
  products: BoxTypeProduct[];
  minPrice: number | null;
  sizeSummary: string | null;
};

/** Price shown on a shop card: the "300" tier with tax, else the first shop tier. */
function cardPrice(prices: BoxTypeProduct["prices"]): number | null {
  const shopPrices = getShopPriceTiers(prices);
  const price = shopPrices.find((tier) => tier.name === "300") ?? shopPrices[0];
  return price ? price.withTax : null;
}

function formatRange(values: number[]): string {
  const min = Math.min(...values);
  const max = Math.max(...values);
  return min === max ? String(min) : `${min}–${max}`;
}

/** "160 x 130 x 80 mm" for one size, per-axis ranges ("160–350 x …") for several. */
function summarizeSizes(products: BoxTypeProduct[]): string | null {
  const dims = products
    .map((product) => product.internalDimensionsMM)
    .filter(
      (d): d is { l: number; w: number; h: number } =>
        typeof d?.l === "number" && typeof d?.w === "number" && typeof d?.h === "number",
    );
  if (dims.length === 0) return null;
  return `${formatRange(dims.map((d) => d.l))} x ${formatRange(dims.map((d) => d.w))} x ${formatRange(dims.map((d) => d.h))} mm`;
}

type ShopClientProps = {
  /** Catalog loaded on the server; null when the backend was unreachable. */
  initialCatalog?: ShopCatalog | null;
};

function ShopPageContent({ initialCatalog = null }: ShopClientProps) {
  const { t } = useLanguage();
  const { formatPrice } = useCurrency();
  const addCartItem = useCartStore((s) => s.addItem);
  const searchParams = useSearchParams();
  const [boxTypes, setBoxTypes] = useState<BoxType[]>(initialCatalog?.boxTypes ?? []);
  const [products, setProducts] = useState<BoxTypeProduct[]>(initialCatalog?.products ?? []);
  const [isLoading, setIsLoading] = useState(initialCatalog == null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [animatedProductId, setAnimatedProductId] = useState<number | null>(null);
  const animationTimeoutRef = useRef<number | null>(null);
  const backendBaseUrl = useMemo(() => getBackendBaseUrl(), []);

  const selectedBoxTypeId = useMemo(() => {
    const param = searchParams.get("boxTypeId");
    if (!param) return null;
    const parsed = Number(param);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }, [searchParams]);

  useEffect(() => {
    // The server already rendered the full catalog; filtering is client-side.
    if (initialCatalog) return;

    let cancelled = false;
    const controller = new AbortController();

    const loadData = async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const catalog = await loadShopCatalog(
          backendBaseUrl,
          { signal: controller.signal },
          selectedBoxTypeId,
        );
        if (cancelled) return;
        setBoxTypes(catalog.boxTypes);
        setProducts(catalog.products);
      } catch (error) {
        if (cancelled || controller.signal.aborted) return;
        setLoadError(error instanceof Error ? error.message : "Failed to load shop");
        setProducts([]);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadData();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [backendBaseUrl, initialCatalog, selectedBoxTypeId]);

  // One card per box type: the size is picked on the product page.
  const cards = useMemo<ShopCard[]>(() => {
    const productsByType = new Map<number, BoxTypeProduct[]>();
    for (const product of products) {
      const list = productsByType.get(product.boxTypeId) ?? [];
      list.push(product);
      productsByType.set(product.boxTypeId, list);
    }
    // An unknown ?boxTypeId shows every type, like the server-side fetch did.
    const filterId = boxTypes.some((type) => type.id === selectedBoxTypeId)
      ? selectedBoxTypeId
      : null;
    return boxTypes.flatMap((boxType) => {
      if (filterId != null && boxType.id !== filterId) return [];
      const typeProducts = productsByType.get(boxType.id) ?? [];
      if (typeProducts.length === 0) return [];
      const prices = typeProducts
        .map((product) => cardPrice(product.prices))
        .filter((price): price is number => price != null);
      return [
        {
          boxType,
          products: typeProducts,
          minPrice: prices.length > 0 ? Math.min(...prices) : null,
          sizeSummary: summarizeSizes(typeProducts),
        },
      ];
    });
  }, [boxTypes, products, selectedBoxTypeId]);

  useEffect(() => {
    return () => {
      if (animationTimeoutRef.current != null) {
        window.clearTimeout(animationTimeoutRef.current);
      }
    };
  }, []);

  const triggerAddToCartAnimation = (productId: number) => {
    if (animationTimeoutRef.current != null) {
      window.clearTimeout(animationTimeoutRef.current);
    }
    setAnimatedProductId(productId);
    animationTimeoutRef.current = window.setTimeout(() => {
      setAnimatedProductId((current) => (current === productId ? null : current));
    }, 700);
  };

  return (
    <section className="w-full bg-white px-6 py-8 lg:px-20">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 text-xs uppercase tracking-wide text-gray-500 lg:text-sm">
          <Link href="/" className="hover:underline">
            {t("common.home")}
          </Link>
          <span className="mx-2">→</span>
          <span className="font-semibold text-gray-700">{t("footer.shop")}</span>
        </div>

        <h1 className="mb-6 text-2xl font-extrabold uppercase tracking-wide text-black lg:text-3xl">
          {t("shop.title")}
        </h1>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[280px_1fr] lg:items-start">
          <aside className="rounded-xl border border-my-light-gray bg-white p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
              {t("shop.categories")}
            </p>
            <div className="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
              <Link
                href="/shop"
                className={`rounded-md border px-3 py-2 text-sm transition lg:w-full ${
                  selectedBoxTypeId == null
                    ? "border-my-blue bg-my-blue text-white"
                    : "border-my-light-gray text-black hover:bg-gray-50"
                }`}
              >
                {t("common.all")}
              </Link>
              {boxTypes.map((type) => (
                <Link
                  key={type.id}
                  href={`/shop?boxTypeId=${type.id}`}
                  className={`rounded-md border px-3 py-2 text-sm transition lg:w-full ${
                    selectedBoxTypeId === type.id
                      ? "border-my-blue bg-my-blue text-white"
                      : "border-my-light-gray text-black hover:bg-gray-50"
                  }`}
                >
                  {boxTypeTitle(t, type.key, type.title)}
                </Link>
              ))}
            </div>
          </aside>

          <div>
            {isLoading ? (
              <p className="text-sm text-gray-500">{t("shop.loading")}</p>
            ) : loadError ? (
              <p className="text-sm text-red-600">{t("productTable.loadError")}</p>
            ) : cards.length === 0 ? (
              <p className="text-sm text-gray-500">{t("shop.emptyFilter")}</p>
            ) : (
              <div className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {cards.map(({ boxType, products: typeProducts, minPrice, sizeSummary }) => {
                  const single = typeProducts.length === 1 ? typeProducts[0] : null;
                  const title = boxTypeTitle(t, boxType.key, boxType.title);
                  const imageUrl = resolvePrimaryImageUrl(backendBaseUrl, boxType.images);
                  const detailsHref = shopCardHref(boxType.key);
                  const isAnimated = single != null && animatedProductId === single.id;
                  const card = (
                    <article className="flex h-full flex-col rounded-xl border border-my-light-gray bg-white p-4 shadow-sm transition hover:border-my-yellow hover:shadow-md">
                      <div className="mb-4 h-44 w-full shrink-0 overflow-hidden rounded-lg bg-my-light-gray2">
                        <img src={imageUrl} alt={title} className="h-full w-full object-contain" />
                      </div>
                      <h2
                        className="line-clamp-2 min-h-12 text-base font-semibold leading-snug text-black"
                        title={title}
                      >
                        {title}
                      </h2>
                      <p className="mt-1 text-sm text-gray-600">
                        {single
                          ? `${t("shop.codeLabel")} ${single.itemNo}`
                          : t("shop.sizesAvailable").replace("{{count}}", String(typeProducts.length))}
                      </p>
                      <p className="mt-1 min-h-5 text-sm text-gray-600">
                        {sizeSummary
                          ? single
                            ? `${t("shop.sizeLabel")} ${sizeSummary}`
                            : sizeSummary
                          : "\u00a0"}
                      </p>
                      <div className="mt-auto pt-3">
                        <p className="text-sm font-semibold text-black">
                          {minPrice != null
                            ? `${t("shop.priceFrom")} ${formatPrice(minPrice)}`
                            : t("shop.priceOnRequest")}
                        </p>
                        {single ? (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.preventDefault();
                              event.stopPropagation();
                              addCartItem({
                                itemNo: single.itemNo,
                                name: single.productName,
                                unitPrice: getMinOrderUnitPrice(single.prices),
                                quantity: MIN_ORDER_QTY,
                                imageUrl,
                              });
                              triggerAddToCartAnimation(single.id);
                            }}
                            className={`mt-3 inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-all duration-300 ${
                              isAnimated
                                ? "border-green-600 bg-green-600 text-white scale-105"
                                : "border-my-red text-my-red hover:bg-my-red hover:text-white"
                            }`}
                          >
                            {isAnimated ? (
                              <FaCheck className="h-3.5 w-3.5" />
                            ) : (
                              <FaShoppingCart className="h-3.5 w-3.5" />
                            )}
                            {isAnimated
                              ? t("productTable.addedToCart")
                              : t("productTable.addToCart")}
                          </button>
                        ) : (
                          <span className="mt-3 inline-flex items-center gap-2 rounded-lg border border-my-red px-3 py-2 text-xs font-semibold text-my-red transition group-hover:bg-my-red group-hover:text-white">
                            {t("shop.chooseSize")}
                            <FaArrowRight className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                    </article>
                  );
                  return detailsHref ? (
                    <Link key={boxType.id} href={detailsHref} className="group block h-full">
                      {card}
                    </Link>
                  ) : (
                    <div key={boxType.id} className="h-full">
                      {card}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function ShopPage(props: ShopClientProps) {
  return (
    <Suspense fallback={null}>
      <ShopPageContent {...props} />
    </Suspense>
  );
}
