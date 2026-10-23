"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import type { ListPropertyTypesDto } from "@/features/property-types/dto/schema"

import { fetchPropertyTypeCollectionApi } from "../services/property-options.api"
import { PROPERTY_TYPES } from "../services/property-options.queries"

export function useFetchPropertyTypeCollection(
  query: ListPropertyTypesDto = {}
) {
  return useQuery({
    queryKey: PROPERTY_TYPES.collectionPage(query),
    queryFn: ({ signal }) => fetchPropertyTypeCollectionApi(query, signal),
    placeholderData: keepPreviousData,
  })
}
