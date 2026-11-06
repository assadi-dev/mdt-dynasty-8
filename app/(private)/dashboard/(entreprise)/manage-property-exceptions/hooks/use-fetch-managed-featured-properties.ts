"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchManagedFeaturedPropertiesApi } from "../services/featured-properties.api"
import { MANAGED_FEATURED_PROPERTIES } from "../services/featured-properties.queries"

// Les biens d'exception du back-office (`manage-property-exceptions:read`) : hors ligne et sans photo compris, dans l'ordre.
export function useFetchManagedFeaturedProperties() {
  return useQuery({
    queryKey: MANAGED_FEATURED_PROPERTIES.collection,
    queryFn: ({ signal }) => fetchManagedFeaturedPropertiesApi(signal),
  })
}
