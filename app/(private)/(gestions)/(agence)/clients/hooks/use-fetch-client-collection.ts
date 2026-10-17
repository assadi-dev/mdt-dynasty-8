"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import type { ListClientsDto } from "@/features/clients/dto/schema"

import { fetchClientCollectionApi } from "../services/clients.api"
import { CLIENTS } from "../services/clients.queries"

// `query` : une page, un tri, une recherche et des filtres. Sans `query`, les valeurs par défaut
// de l'API. Ne connaît pas l'URL : réutilisable hors du tableau (liste déroulante, widget).
export function useFetchClientCollection(query: ListClientsDto = {}) {
  return useQuery({
    queryKey: CLIENTS.collectionPage(query),
    queryFn: ({ signal }) => fetchClientCollectionApi(query, signal),
    // Pendant le chargement d'une autre page, la liste garde les lignes affichées au lieu de
    // repasser en squelette.
    placeholderData: keepPreviousData,
  })
}
