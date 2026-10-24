"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchTaxCollectionApi } from "../services/taxes.api"
import { TAXES } from "../services/taxes.queries"

// Le nombre de taxes, pour l'onglet : une page d'une ligne, dont on ne lit que le total. `enabled`
// faux (pas le droit de lecture) : aucune requête.
export function useFetchTaxCount({ enabled }: { enabled: boolean }) {
  return useQuery({
    queryKey: TAXES.count,
    queryFn: async ({ signal }) =>
      (await fetchTaxCollectionApi({ page: 1, pageSize: 1 }, signal)).total,
    enabled,
  })
}
