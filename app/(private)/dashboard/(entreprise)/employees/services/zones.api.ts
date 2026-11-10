import { readHttpError } from "@/core/http/http-errors"
import {
  ZoneCollectionSchema,
  type ListZonesDto,
} from "@/features/zones/dto/schema"
import { toQueryString } from "@/lib/query-string"

const COLLECTION_URL = "/api/v1/zones"

// Les zones, pour la liste de choix de l'affectation d'un employé. Sans `query`, l'API applique ses
// valeurs par défaut : première page, 25 lignes, les plus récentes d'abord. Exige `zone:read` (403 sinon).
// `signal` annule la requête quand TanStack Query n'en a plus besoin.
export const fetchZoneCollectionApi = async (
  query: ListZonesDto = {},
  signal?: AbortSignal
) => {
  const queryString = toQueryString(query)
  const response = await fetch(
    queryString ? `${COLLECTION_URL}?${queryString}` : COLLECTION_URL,
    { signal }
  )
  if (!response.ok) throw await readHttpError(response)
  return ZoneCollectionSchema.parse(await response.json())
}
