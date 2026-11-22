import { readHttpError } from "@/core/http/http-errors"
import {
  AuditLogCollectionSchema,
  AuditLogDetailSchema,
  type ListAuditLogsDto,
} from "@/features/audit/dto/schema"
import { toQueryString } from "@/lib/query-string"

// La collection se lit au pluriel, une ligne au singulier (`app/api/v1/(audit-logs)`). Aucune écriture : le journal
// s'écrit par les services des features.
const COLLECTION_URL = "/api/v1/audit-logs"
const ITEM_URL = "/api/v1/audit-log"

// Sans `query`, l'API applique ses valeurs par défaut : première page, 25 lignes, les plus récentes d'abord, aucune période.
// `signal` annule la requête quand TanStack Query n'en a plus besoin.
export const fetchAuditLogCollectionApi = async (
  query: ListAuditLogsDto = {},
  signal?: AbortSignal
) => {
  const queryString = toQueryString(query)
  const response = await fetch(
    queryString ? `${COLLECTION_URL}?${queryString}` : COLLECTION_URL,
    { signal }
  )
  if (!response.ok) throw await readHttpError(response)
  return AuditLogCollectionSchema.parse(await response.json())
}

// Le détail d'une ligne : ce qui a changé, ce qui a été saisi ou l'instantané d'une suppression. 404 : ligne inconnue.
export const fetchAuditLogApi = async (id: string, signal?: AbortSignal) => {
  const response = await fetch(`${ITEM_URL}/${encodeURIComponent(id)}`, {
    signal,
  })
  if (!response.ok) throw await readHttpError(response)
  return AuditLogDetailSchema.parse(await response.json())
}
