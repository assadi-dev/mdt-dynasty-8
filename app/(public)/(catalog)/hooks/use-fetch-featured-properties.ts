"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchFeaturedPropertiesApi } from "../services/featured-properties.api"
import { FEATURED_PROPERTIES } from "../services/featured-properties.queries"

// Les biens d'exception de l'accueil, dans l'ordre d'affichage (le premier est la grande carte). La page les a
// préchargés côté serveur (`HydrationBoundary`) : le hook les lit déjà dans le cache, sans squelette ni requête
// au premier rendu, et ne les relit qu'une fois `staleTime` écoulé.
export function useFetchFeaturedProperties() {
  return useQuery({
    queryKey: FEATURED_PROPERTIES.collection,
    queryFn: ({ signal }) => fetchFeaturedPropertiesApi(signal),
  })
}
