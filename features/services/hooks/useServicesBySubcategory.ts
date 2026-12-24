"use client";
import type { SupportedLanguage } from "@/constants/settings";
import { GET_SERVICE_SUB_CATEGORY_SERVICES_BY_SLUG } from "@/graphql/services/queries";
import { useQuery } from "@apollo/client/react";
import { useState } from "react";

import type { ServiceSubCategoryDetail, ServicesConnection } from "../types";
import { apiLanguage } from "@/i18n/locale";

const DEFAULT_PAGE_SIZE = 12;

export function useServicesBySubcategory({
  slug,
  language,
}: {
  slug: string;
  language: SupportedLanguage;
}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  // The sub category header only needs to travel once; pagination keeps
  // serving it from the cache.
  const requireServiceSubCategoryFetch = page === 1;

  const { data, loading, error, previousData } = useQuery<{
    getServiceSubCategoryServicesBySlug: {
      serviceSubCategory?: ServiceSubCategoryDetail;
      services: ServicesConnection;
    } | null;
  }>(GET_SERVICE_SUB_CATEGORY_SERVICES_BY_SLUG, {
    variables: {
      slug,
      language: apiLanguage(language),
      page,
      pageSize,
      isActive: true,
      requireServiceSubCategoryFetch,
    },
    fetchPolicy: "cache-and-network",
    notifyOnNetworkStatusChange: true,
  });

  const payload =
    data?.getServiceSubCategoryServicesBySlug ??
    previousData?.getServiceSubCategoryServicesBySlug;

  return {
    services: payload?.services.nodes ?? [],
    pageInfo: payload?.services.pageInfo,
    serviceSubCategory:
      data?.getServiceSubCategoryServicesBySlug?.serviceSubCategory ??
      previousData?.getServiceSubCategoryServicesBySlug?.serviceSubCategory ??
      null,
    loading,
    error,
    pageSize,
    handlePageChange: setPage,
    handlePageSizeChange: (size: number) => {
      setPageSize(size);
      setPage(1);
    },
  };
}
