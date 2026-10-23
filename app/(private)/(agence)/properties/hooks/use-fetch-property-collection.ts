"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import type { ListPropertiesDto } from "@/features/properties/dto/schema"

import { fetchPropertyCollectionApi } from "../services/properties.api"
import { PROPERTIES } from "../services/properties.queries"

// `query` : une page, un tri, une recherche et des filtres. Sans `query`, les valeurs par défaut
// de l'API. Ne connaît pas l'URL : réutilisable hors du tableau (liste déroulante, widget).
export function useFetchPropertyCollection(query: ListPropertiesDto = {}) {
  return useQuery({
    queryKey: PROPERTIES.collectionPage(query),
    queryFn: ({ signal }) => fetchPropertyCollectionApi(query, signal),
    // Pendant le chargement d'une autre page, la liste garde les lignes affichées au lieu de
    // repasser en squelette.
    placeholderData: keepPreviousData,
  })
}
