"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchPropertyTypeCollectionApi } from "@/app/(private)/dashboard/(entreprise)/properties/services/property-options.api"
import { PROPERTY_TYPES } from "@/app/(private)/dashboard/(entreprise)/properties/services/property-options.queries"

// Le nombre de types de biens, pour l'onglet : une page d'une ligne, dont on ne lit que le total. `enabled`
// faux (pas le droit de lecture) : aucune requête.
export function useFetchPropertyTypeCount({ enabled }: { enabled: boolean }) {
  return useQuery({
    queryKey: PROPERTY_TYPES.count,
    queryFn: async ({ signal }) =>
      (await fetchPropertyTypeCollectionApi({ page: 1, pageSize: 1 }, signal))
        .total,
    enabled,
  })
}
