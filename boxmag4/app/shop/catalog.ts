/**
 * Shop catalog loader shared by the server page (so the product cards and
 * their links are in the HTML crawlers see) and the client page (fallback
 * when the server could not reach the backend).
 */

export type ShopBoxType = {
  id: number;
  title: string;
  key: string;
  images: Array<{
    id: number;
    url: string;
    sortOrder: number;
    altText: string | null;
    isPrimary: boolean;
  }>;
  isActive: boolean;
};

export type ShopProduct = {
  id: number;
  boxTypeId: number;
  itemNo: string;
  productName: string;
  internalDimensionsMM?: {
    l: number;
    w: number;
    h: number;
  };
  prices: Array<{
    id: number;
    name: string;
    withoutTax: number;
    withTax: number;
  }>;
};

export type ShopCatalog = {
  boxTypes: ShopBoxType[];
  products: ShopProduct[];
};

type ApiPayload<T> = { ok?: boolean; message?: string; data?: T };

type ApiProduct = Omit<ShopProduct, "boxTypeId" | "prices"> & {
  prices?: ShopProduct["prices"];
};

/**
 * Active box types, plus the products of `onlyBoxTypeId` when it names an
 * active type, else of every active type. Throws when the backend fails.
 */
export async function loadShopCatalog(
  backendBaseUrl: string,
  init: RequestInit = {},
  onlyBoxTypeId: number | null = null,
): Promise<ShopCatalog> {
  const boxTypesResponse = await fetch(`${backendBaseUrl}/api/box-types`, init);
  const boxTypesPayload = (await boxTypesResponse.json()) as ApiPayload<ShopBoxType[]>;
  if (
    !boxTypesResponse.ok ||
    boxTypesPayload.ok !== true ||
    !Array.isArray(boxTypesPayload.data)
  ) {
    throw new Error(boxTypesPayload.message ?? "Failed to load box types");
  }

  const boxTypes = boxTypesPayload.data
    .filter((type) => type.isActive)
    .map((type) => ({ ...type, key: String(type.key ?? "") }));
  const selected = boxTypes.find((type) => type.id === onlyBoxTypeId);
  const targetTypes = selected ? [selected] : boxTypes;

  const productLists = await Promise.all(
    targetTypes.map(async (type) => {
      const productsResponse = await fetch(
        `${backendBaseUrl}/api/box-types/${type.id}/products`,
        init,
      );
      const productsPayload = (await productsResponse.json()) as ApiPayload<ApiProduct[]>;
      if (
        !productsResponse.ok ||
        productsPayload.ok !== true ||
        !Array.isArray(productsPayload.data)
      ) {
        throw new Error(productsPayload.message ?? "Failed to load products");
      }

      return productsPayload.data.map((product) => ({
        id: product.id,
        boxTypeId: type.id,
        itemNo: String(product.itemNo ?? ""),
        productName: String(product.productName ?? ""),
        internalDimensionsMM: product.internalDimensionsMM,
        prices: Array.isArray(product.prices) ? product.prices : [],
      }));
    }),
  );

  return { boxTypes, products: productLists.flat() };
}

/**
 * Product page URL for a box type card. Always the canonical URL (no
 * `?itemNo=`): the product page picks the first size by default, so a
 * single-size type needs no query, and crawlers see links to the canonical.
 */
export function shopCardHref(boxTypeKey: string): string | null {
  const key = boxTypeKey.trim();
  return key.length > 0 ? `/products/${encodeURIComponent(key)}` : null;
}
