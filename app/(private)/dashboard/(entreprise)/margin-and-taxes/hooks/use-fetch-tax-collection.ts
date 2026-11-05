"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import type { ListTaxesDto } from "@/features/taxes/dto/schema"

import { fetchTaxCollectionApi } from "../services/taxes.api"
import { TAXES } from "../services/taxes.queries"

// `query` : une page, un tri et une recherche. Sans `query`, les valeurs par défaut de l'API. Ne
// connaît pas l'URL : réutilisable hors du tableau (liste déroulante, widget).
export function useFetchTaxCollection(query: ListTaxesDto = {}) {
  return useQuery({
    queryKey: TAXES.collectionPage(query),
    queryFn: ({ signal }) => fetchTaxCollectionApi(query, signal),
    // Pendant le chargement d'une autre page, le tableau garde les lignes affichées au lieu de
    // repasser en squelette.
    placeholderData: keepPreviousData,
  })
}
