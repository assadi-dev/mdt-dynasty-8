"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import type { ListAccountsDto } from "@/features/accounts/dto/schema"

import { fetchAccountCollectionApi } from "../services/accounts.api"
import { ACCOUNTS } from "../services/accounts.queries"

// `query` : une page, un tri, une recherche et des filtres. Sans `query`, les valeurs par défaut
// de l'API. Ne connaît pas l'URL : réutilisable hors du tableau (liste déroulante, widget).
export function useFetchAccountCollection(query: ListAccountsDto = {}) {
  return useQuery({
    queryKey: ACCOUNTS.collectionPage(query),
    queryFn: ({ signal }) => fetchAccountCollectionApi(query, signal),
    // Pendant le chargement d'une autre page, le tableau garde les lignes affichées au lieu de
    // repasser en squelette.
    placeholderData: keepPreviousData,
  })
}
