import { readHttpError } from "@/core/http/http-errors"
import {
  DeleteManySaleLocationsResultSchema,
  SaleLocationCollectionSchema,
  SaleLocationSchema,
  type CreateSaleLocationDto,
  type ListSaleLocationsDto,
  type UpdateSaleLocationDto,
} from "@/features/sale-locations/dto/schema"
import { toQueryString } from "@/lib/query-string"

// La collection se lit et se supprime au pluriel, une location ou vente se supprime au singulier
// (`app/api/v1/(sale-locations)`).
const COLLECTION_URL = "/api/v1/sale-locations"
const ITEM_URL = "/api/v1/sale-location"
const JSON_HEADERS = { "Content-Type": "application/json" }

// Sans `query`, l'API applique ses valeurs par défaut : première page, 25 lignes, les plus récentes
// d'abord. `signal` annule la requête quand TanStack Query n'en a plus besoin.
export const fetchSaleLocationCollectionApi = async (
  query: ListSaleLocationsDto = {},
  signal?: AbortSignal
) => {
  const queryString = toQueryString(query)
  const response = await fetch(
    queryString ? `${COLLECTION_URL}?${queryString}` : COLLECTION_URL,
    { signal }
  )
  if (!response.ok) throw await readHttpError(response)
  return SaleLocationCollectionSchema.parse(await response.json())
}

// Enregistre une location ou vente. L'API recalcule le prix (marge, taxes, total) : le corps ne porte que les
// choix de l'employé. Elle répond 201 avec la transaction enregistrée.
export const createSaleLocationApi = async (dto: CreateSaleLocationDto) => {
  const response = await fetch(ITEM_URL, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(dto),
  })
  if (!response.ok) throw await readHttpError(response)
  return SaleLocationSchema.parse(await response.json())
}

// Modifie le statut, les clés ou la facture d'une location ou vente : seuls les champs envoyés changent.
export const updateSaleLocationApi = async (
  id: string,
  dto: UpdateSaleLocationDto
) => {
  const response = await fetch(`${ITEM_URL}/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: JSON_HEADERS,
    body: JSON.stringify(dto),
  })
  if (!response.ok) throw await readHttpError(response)
  return SaleLocationSchema.parse(await response.json())
}

// Supprime une location ou vente. L'API répond sans corps (204) ou lève : 404 si elle n'existe plus.
export const removeSaleLocationApi = async (id: string): Promise<void> => {
  const response = await fetch(`${ITEM_URL}/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
  if (!response.ok) throw await readHttpError(response)
}

// Supprime plusieurs locations ou ventes, résultat une par une : `success` liste les ids supprimés,
// `fail` les autres avec leur raison. Un échec partiel ne lève pas ; seule une demande refusée
// (permission, sélection vide) lève.
export const removeSaleLocationsApi = async (ids: string[]) => {
  const response = await fetch(COLLECTION_URL, {
    method: "DELETE",
    headers: JSON_HEADERS,
    body: JSON.stringify({ ids }),
  })
  if (!response.ok) throw await readHttpError(response)
  return DeleteManySaleLocationsResultSchema.parse(await response.json())
}
