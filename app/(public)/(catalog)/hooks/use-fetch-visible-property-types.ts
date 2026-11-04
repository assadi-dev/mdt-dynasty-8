"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchVisiblePropertyTypesApi } from "../services/property-types.api"
import { VISIBLE_PROPERTY_TYPES } from "../services/property-types.queries"

// Les types de biens visibles, dans l'ordre d'affichage : les choix de la liste « Type de bien » du catalogue. La
// section les a préchargés côté serveur (`HydrationBoundary`) : le hook les lit déjà dans le cache, sans requête au
// premier rendu.
export function useFetchVisiblePropertyTypes() {
  return useQuery({
    queryKey: VISIBLE_PROPERTY_TYPES.collection,
    queryFn: ({ signal }) => fetchVisiblePropertyTypesApi(signal),
  })
}
