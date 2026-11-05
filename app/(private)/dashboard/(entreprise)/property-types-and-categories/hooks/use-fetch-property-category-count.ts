"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchPropertyCategoryCollectionApi } from "@/app/(private)/dashboard/(entreprise)/properties/services/property-options.api"
import { PROPERTY_CATEGORIES } from "@/app/(private)/dashboard/(entreprise)/properties/services/property-options.queries"

// Le nombre de catégories de biens, pour l'onglet : une page d'une ligne, dont on ne lit que le total.
// `enabled` faux (pas le droit de lecture) : aucune requête.
export function useFetchPropertyCategoryCount({
  enabled,
}: {
  enabled: boolean
}) {
  return useQuery({
    queryKey: PROPERTY_CATEGORIES.count,
    queryFn: async ({ signal }) =>
      (
        await fetchPropertyCategoryCollectionApi(
          { page: 1, pageSize: 1 },
          signal
        )
      ).total,
    enabled,
  })
}
