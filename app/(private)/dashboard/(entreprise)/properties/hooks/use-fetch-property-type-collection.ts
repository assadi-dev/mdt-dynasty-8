"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import type { ListPropertyTypesDto } from "@/features/property-types/dto/schema"

import { fetchPropertyTypeCollectionApi } from "../services/property-options.api"
import { PROPERTY_TYPES } from "../services/property-options.queries"

// `enabled` coupe la requête pour qui n'a pas `property-type:read` : l'API refuserait.
export function useFetchPropertyTypeCollection(
  query: ListPropertyTypesDto = {},
  { enabled = true }: { enabled?: boolean } = {}
) {
  return useQuery({
    queryKey: PROPERTY_TYPES.collectionPage(query),
    queryFn: ({ signal }) => fetchPropertyTypeCollectionApi(query, signal),
    placeholderData: keepPreviousData,
    enabled,
  })
}
