"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import type { ListAuditLogsDto } from "@/features/audit/dto/schema"

import { fetchAuditLogCollectionApi } from "../services/audit-logs.api"
import { AUDIT_LOGS } from "../services/audit-logs.queries"

// `query` : une page, un tri, une recherche et des filtres. Sans `query`, les valeurs par défaut de l'API. Ne connaît pas l'URL :
// réutilisable hors du tableau (l'historique d'une fiche, plus tard).
export function useFetchAuditLogCollection(query: ListAuditLogsDto = {}) {
  return useQuery({
    queryKey: AUDIT_LOGS.collectionPage(query),
    queryFn: ({ signal }) => fetchAuditLogCollectionApi(query, signal),
    // Pendant le chargement d'une autre page, le tableau garde les lignes affichées au lieu de repasser en squelette.
    placeholderData: keepPreviousData,
  })
}
