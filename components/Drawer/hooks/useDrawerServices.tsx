import { useQuery } from "@apollo/client/react";
import { useMemo } from "react";
import { useParams } from "next/navigation";
import { GET_SERVICES_CATALOG } from "@/graphql/services/queries";
import { apiLanguage } from "@/i18n/locale";
import { DEFAULT_LANGUAGE } from "@/constants/settings";

type ServiceSubCategoryItem = {
  id: number;
  name: string;
  slug: string;
};

type ServiceCatalogItem = {
  id: number;
  name: string;
  slug: string;
  subCategoryItems: ServiceSubCategoryItem[];
};

type L2Item = { label: string; route: string };
export type L1Item = { label: string; route: string; children?: L2Item[] };

// Maps the catalog response into the L1 > L2 accordion structure:
//   ServiceCatalogItem > ServiceSubCategoryItem
function mapCatalogToAccordion(items: ServiceCatalogItem[]): L1Item[] {
  return items.map((cat) => ({
    label: cat.name,
    route: `/services/${cat.slug}`,
    children: cat.subCategoryItems.map((sub) => ({
      label: sub.name,
      route: `/services/${cat.slug}/${sub.slug}`,
    })),
  }));
}

// `enabled` should be false until the drawer has been opened at least once.
export function useDrawerServices(enabled: boolean) {
  const params = useParams();
  const lang = typeof params?.lang === "string" ? params.lang : DEFAULT_LANGUAGE;
  const language = apiLanguage(lang);

  const { data, loading } = useQuery<{ getServiceCatalog: ServiceCatalogItem[] }>(
    GET_SERVICES_CATALOG,
    {
      variables: { language },
      fetchPolicy: "cache-first",
      skip: !enabled,
    },
  );

  const items = useMemo<L1Item[]>(
    () => (data?.getServiceCatalog ? mapCatalogToAccordion(data.getServiceCatalog) : []),

    [data],
  );

  return { items, loading };
}
