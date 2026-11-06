"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchSimilarPropertiesApi } from "../services/similar-properties.api"
import { SIMILAR_PROPERTIES } from "../services/similar-properties.queries"

// Les biens similaires d'un bien (mockés pour l'instant, cf. `similar-properties.api.ts`). `page.tsx` les a préchargés :
// la section est déjà décidée au premier rendu (présente s'il y en a au moins un, absente sinon).
export function useFetchSimilarProperties(id: string) {
  return useQuery({
    queryKey: SIMILAR_PROPERTIES.collection(id),
    queryFn: ({ signal }) => fetchSimilarPropertiesApi(id, signal),
  })
}
