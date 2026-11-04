"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchLatestDecoratorsApi } from "../services/decorators.api"
import { LATEST_DECORATORS } from "../services/decorators.queries"

// Les derniers décorateurs inscrits, du plus récent au plus ancien (huit au plus). La section les a préchargés côté serveur
// (`HydrationBoundary`) : le hook les lit déjà dans le cache, sans squelette ni requête au premier rendu, et ne les relit
// qu'une fois `staleTime` écoulé.
export function useFetchLatestDecorators() {
  return useQuery({
    queryKey: LATEST_DECORATORS.collection,
    queryFn: ({ signal }) => fetchLatestDecoratorsApi(signal),
  })
}
