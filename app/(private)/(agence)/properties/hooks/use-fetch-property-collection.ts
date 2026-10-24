"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import type { ListPropertiesDto } from "@/features/properties/dto/schema"

import {
  fetchAvailablePropertyCollectionApi,
  fetchPropertyCollectionApi,
} from "../services/properties.api"
import { PROPERTIES } from "../services/properties.queries"
import type { PropertyScope } from "../types/property"

// `query` : une page, un tri, une recherche et des filtres. Sans `query`, les valeurs par défaut
// de l'API. Ne connaît pas l'URL : réutilisable hors du tableau (liste déroulante, widget).
//
// `scope` : `"available"` lit la liste de la page « Biens disponibles » (`GET /available-properties`, page « Biens
// disponibles »), `"all"` (le défaut) la liste complète.
export function useFetchPropertyCollection(
  query: ListPropertiesDto = {},
  scope: PropertyScope = "all"
) {
  const available = scope === "available"
  return useQuery({
    queryKey: available
      ? PROPERTIES.availablePage(query)
      : PROPERTIES.collectionPage(query),
    queryFn: ({ signal }) =>
      (available
        ? fetchAvailablePropertyCollectionApi
        : fetchPropertyCollectionApi)(query, signal),
    // Pendant le chargement d'une autre page, la liste garde les lignes affichées au lieu de
    // repasser en squelette.
    placeholderData: keepPreviousData,
  })
}
