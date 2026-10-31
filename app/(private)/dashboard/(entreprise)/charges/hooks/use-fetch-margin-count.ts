"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchMarginCollectionApi } from "../services/margins.api"
import { MARGINS } from "../services/margins.queries"

// Le nombre de marges, pour l'onglet : une page d'une ligne, dont on ne lit que le total. `enabled`
// faux (pas le droit de lecture) : aucune requête.
export function useFetchMarginCount({ enabled }: { enabled: boolean }) {
  return useQuery({
    queryKey: MARGINS.count,
    queryFn: async ({ signal }) =>
      (await fetchMarginCollectionApi({ page: 1, pageSize: 1 }, signal)).total,
    enabled,
  })
}
