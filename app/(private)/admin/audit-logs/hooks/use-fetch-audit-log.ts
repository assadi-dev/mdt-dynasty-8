"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchAuditLogApi } from "../services/audit-logs.api"
import { AUDIT_LOGS } from "../services/audit-logs.queries"

// Le détail d'une ligne du journal, lu à l'ouverture de sa fenêtre. Une ligne ne change jamais : on la garde en cache.
const DETAIL_STALE_TIME = 5 * 60_000

export function useFetchAuditLog(id: string) {
  return useQuery({
    queryKey: AUDIT_LOGS.detail(id),
    queryFn: ({ signal }) => fetchAuditLogApi(id, signal),
    staleTime: DETAIL_STALE_TIME,
  })
}
