"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import type { ListTransactionTypesDto } from "@/features/transaction-types/dto/schema"

import { fetchMarginCollectionApi } from "../services/margins.api"
import { MARGINS } from "../services/margins.queries"

// `query` : une page, un tri, une recherche et un filtre. Sans `query`, les valeurs par défaut de
// l'API. Ne connaît pas l'URL : réutilisable hors du tableau (liste déroulante, widget).
export function useFetchMarginCollection(query: ListTransactionTypesDto = {}) {
  return useQuery({
    queryKey: MARGINS.collectionPage(query),
    queryFn: ({ signal }) => fetchMarginCollectionApi(query, signal),
    // Pendant le chargement d'une autre page, le tableau garde les lignes affichées au lieu de
    // repasser en squelette.
    placeholderData: keepPreviousData,
  })
}
