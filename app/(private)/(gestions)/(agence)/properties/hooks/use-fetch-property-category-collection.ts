"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import type { ListPropertyCategoriesDto } from "@/features/property-categories/dto/schema"

import { fetchPropertyCategoryCollectionApi } from "../services/property-options.api"
import { PROPERTY_CATEGORIES } from "../services/property-options.queries"

export function useFetchPropertyCategoryCollection(
  query: ListPropertyCategoriesDto = {}
) {
  return useQuery({
    queryKey: PROPERTY_CATEGORIES.collectionPage(query),
    queryFn: ({ signal }) => fetchPropertyCategoryCollectionApi(query, signal),
    placeholderData: keepPreviousData,
  })
}
