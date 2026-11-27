import { readHttpError } from "@/core/http/http-errors"
import {
  DELETE_MANY_ZONES_MAX,
  DeleteManyZonesResultSchema,
  ZoneSchema,
  ZoneWithUsageCollectionSchema,
  type CreateZoneDto,
  type ListZonesDto,
  type UpdateZoneDto,
} from "@/features/zones/dto/schema"
import { toQueryString } from "@/lib/query-string"
import { sendInBatches } from "@/lib/send-in-batches"

// La collection se lit et se supprime au pluriel ; une zone se crée, se modifie et se supprime au
// singulier (`app/api/v1/(zones)`).
const COLLECTION_URL = "/api/v1/zones"
const ITEM_URL = "/api/v1/zone"
const JSON_HEADERS = { "Content-Type": "application/json" }

// Sans `query`, l'API applique ses valeurs par défaut : première page, 25 lignes, les plus
// récentes d'abord. Chaque secteur porte le nombre de marges qui l'utilisent (`transactionTypeCount`).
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
  return ZoneWithUsageCollectionSchema.parse(await response.json())
}

// Crée une zone : 201 avec la zone créée, 409 si son nom est déjà pris.
export const createZoneApi = async (input: CreateZoneDto) => {
  const response = await fetch(ITEM_URL, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return ZoneSchema.parse(await response.json())
}

// Modifie une zone : seuls les champs envoyés changent (au moins un) ; `description: null` efface
// la description. L'id part dans l'URL, jamais dans le corps.
export const updateZoneApi = async (id: string, input: UpdateZoneDto) => {
  const response = await fetch(`${ITEM_URL}/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return ZoneSchema.parse(await response.json())
}

// Supprime une zone. L'API répond sans corps (204) ou lève : 404 si elle n'existe plus.
export const removeZoneApi = async (id: string): Promise<void> => {
  const response = await fetch(`${ITEM_URL}/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
  if (!response.ok) throw await readHttpError(response)
}

// Supprime plusieurs zones, résultat zone par zone : `success` liste les ids supprimés, `fail` les
// autres avec leur raison. Un échec partiel ne lève pas ; seule une demande refusée (permission,
// sélection vide) lève.
export const removeZonesApi = (ids: string[]) =>
  sendInBatches(ids, DELETE_MANY_ZONES_MAX, async (batch) => {
    const response = await fetch(COLLECTION_URL, {
      method: "DELETE",
      headers: JSON_HEADERS,
      body: JSON.stringify({ ids: batch }),
    })
    if (!response.ok) throw await readHttpError(response)
    return DeleteManyZonesResultSchema.parse(await response.json())
  })
