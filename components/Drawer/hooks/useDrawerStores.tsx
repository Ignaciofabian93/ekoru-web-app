import { GET_STORES_CATALOG } from "@/graphql/stores/queries";
import { useQuery } from "@apollo/client/react";
import { useMemo } from "react";
import { useParams } from "next/navigation";
import { apiLanguage } from "@/i18n/locale";
import { DEFAULT_LANGUAGE } from "@/constants/settings";

// Mirrors the StoreCatalogItem / StoreSubCategoryItem GraphQL types
type StoreSubCategoryItem = {
  id: number;
  name: string;
  slug: string;
};

type StoreCatalogItem = {
  id: number;
  name: string;
  slug: string;
  subCategoryItems: StoreSubCategoryItem[];
};

type L2Item = { label: string; route: string };
export type L1Item = { label: string; route: string; children?: L2Item[] };

// Maps the catalog response into the L1 > L2 accordion structure:
//   StoreCatalogItem > StoreSubCategoryItem
// Routes match app/[lang]/stores/[storeId]/[subcategory], where the first
// segment carries the category slug.
export function mapCatalogToAccordion(items: StoreCatalogItem[]): L1Item[] {
  return items.map((cat) => ({
    label: cat.name,
    route: `/stores/${cat.slug}`,
    children: cat.subCategoryItems.map((sub) => ({
      label: sub.name,
      route: `/stores/${cat.slug}/${sub.slug}`,
    })),
  }));
}

// `enabled` should be false until the drawer has been opened at least once.
// This prevents firing a network request on app startup since the Drawer is
// always mounted in the layout tree even when hidden.
export function useDrawerStores(enabled: boolean) {
  const params = useParams();
  const lang = typeof params?.lang === "string" ? params.lang : DEFAULT_LANGUAGE;
  const language = apiLanguage(lang);

  const { data, loading } = useQuery<{ getStoreCatalog: StoreCatalogItem[] }>(GET_STORES_CATALOG, {
    variables: { language },
    fetchPolicy: "cache-first",
    skip: !enabled,
  });

  // Memoize the mapped result so the array reference is stable between renders.
  // mapCatalogToAccordion is only re-run when the raw API data actually changes.
  const items = useMemo<L1Item[]>(
    () => (data?.getStoreCatalog ? mapCatalogToAccordion(data.getStoreCatalog) : []),
    [data],
  );

  return { items, loading };
}
