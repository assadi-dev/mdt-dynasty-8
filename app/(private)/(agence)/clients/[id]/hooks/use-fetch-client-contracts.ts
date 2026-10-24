"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { fetchClientContractsApi } from "../services/client-contracts.api"
import { CLIENT_CONTRACTS } from "../services/client-contracts.queries"
import type { ListClientContractsDto } from "../types/contract"

// Les contrats d'un client, une page à la fois. `enabled` coupe la requête sur un onglet qui ne
// liste pas de contrats. Pendant le chargement d'une autre page, la liste garde ses cartes.
export function useFetchClientContracts(
  clientId: string,
  query: ListClientContractsDto,
  { enabled = true }: { enabled?: boolean } = {}
) {
  return useQuery({
    queryKey: CLIENT_CONTRACTS.page(clientId, query),
    queryFn: ({ signal }) => fetchClientContractsApi(clientId, query, signal),
    placeholderData: keepPreviousData,
    enabled,
  })
}
