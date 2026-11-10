"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchZoneCollectionApi } from "../services/zones.api"
import { ZONES } from "../services/zones.queries"

// Le nombre de secteurs, pour l'onglet : une page d'une ligne, dont on ne lit que le total. `enabled`
// faux (pas le droit de lecture) : aucune requête.
export function useFetchZoneCount({ enabled }: { enabled: boolean }) {
  return useQuery({
    queryKey: ZONES.count,
    queryFn: async ({ signal }) =>
      (await fetchZoneCollectionApi({ page: 1, pageSize: 1 }, signal)).total,
    enabled,
  })
}
