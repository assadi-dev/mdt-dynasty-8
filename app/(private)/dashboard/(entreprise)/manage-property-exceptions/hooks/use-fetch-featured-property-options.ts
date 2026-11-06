"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchFeaturedPropertyOptionsApi } from "../services/featured-properties.api"
import { MANAGED_FEATURED_PROPERTIES } from "../services/featured-properties.queries"

// Les choix de la page (`manage-property-exceptions:read`) : les filtres visibles et les biens en ligne. `enabled` les laisse
// à quelqu'un qui ne peut pas modifier.
export function useFetchFeaturedPropertyOptions({ enabled = true } = {}) {
  return useQuery({
    queryKey: MANAGED_FEATURED_PROPERTIES.options,
    queryFn: ({ signal }) => fetchFeaturedPropertyOptionsApi(signal),
    enabled,
  })
}
