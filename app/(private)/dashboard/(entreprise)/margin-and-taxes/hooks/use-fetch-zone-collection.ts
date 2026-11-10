"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import type { ListZonesDto } from "@/features/zones/dto/schema"

import { fetchZoneCollectionApi } from "../services/zones.api"
import { ZONES } from "../services/zones.queries"

// `query` : une page, un tri et une recherche. Sans `query`, les valeurs par défaut de l'API. Ne
// connaît pas l'URL : réutilisable hors du tableau (liste déroulante, widget).
export function useFetchZoneCollection(query: ListZonesDto = {}) {
  return useQuery({
    queryKey: ZONES.collectionPage(query),
    queryFn: ({ signal }) => fetchZoneCollectionApi(query, signal),
    // Pendant le chargement d'une autre page, le tableau garde les lignes affichées au lieu de
    // repasser en squelette.
    placeholderData: keepPreviousData,
  })
}
