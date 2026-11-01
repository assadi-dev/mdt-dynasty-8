"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import type { ListTransactionsDto } from "@/features/transactions/dto/schema"

import { fetchTransactionCollectionApi } from "../services/transactions.api"
import { TRANSACTIONS } from "../services/transactions.queries"

// `query` : une page, un tri, une recherche et des filtres. Sans `query`, les valeurs par défaut de l'API.
// Ne connaît pas l'URL : réutilisable hors du tableau (fiche d'un client, d'un bien).
export function useFetchTransactionCollection(query: ListTransactionsDto = {}) {
  return useQuery({
    queryKey: TRANSACTIONS.collectionPage(query),
    queryFn: ({ signal }) => fetchTransactionCollectionApi(query, signal),
    // Pendant le chargement d'une autre page, le tableau garde les lignes affichées au lieu de repasser en
    // squelette.
    placeholderData: keepPreviousData,
  })
}
