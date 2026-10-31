"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import type { ListSaleLocationsDto } from "@/features/sale-locations/dto/schema"

import { fetchSaleLocationCollectionApi } from "../services/sale-locations.api"
import { SALE_LOCATIONS } from "../services/sale-locations.queries"

// `query` : une page, un tri, une recherche et des filtres. Sans `query`, les valeurs par défaut de l'API.
// Ne connaît pas l'URL : réutilisable hors du tableau (fiche d'un client, d'un bien).
export function useFetchSaleLocationCollection(
  query: ListSaleLocationsDto = {}
) {
  return useQuery({
    queryKey: SALE_LOCATIONS.collectionPage(query),
    queryFn: ({ signal }) => fetchSaleLocationCollectionApi(query, signal),
    // Pendant le chargement d'une autre page, le tableau garde les lignes affichées au lieu de repasser en
    // squelette.
    placeholderData: keepPreviousData,
  })
}
