"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import type { ListClientDocumentsDto } from "@/features/client-documents/dto/schema"

import { fetchClientDocumentsApi } from "../services/client-documents.api"
import { CLIENT_DOCUMENTS } from "../services/client-documents.queries"

// Les documents d'un client, une page à la fois. `enabled` coupe la requête sur un onglet qui ne liste pas de
// documents. Pendant le chargement d'une autre page, la liste garde ses cartes.
export function useFetchClientDocuments(
  clientId: string,
  query: ListClientDocumentsDto,
  { enabled = true }: { enabled?: boolean } = {}
) {
  return useQuery({
    queryKey: CLIENT_DOCUMENTS.page(clientId, query),
    queryFn: ({ signal }) => fetchClientDocumentsApi(clientId, query, signal),
    placeholderData: keepPreviousData,
    enabled,
  })
}
