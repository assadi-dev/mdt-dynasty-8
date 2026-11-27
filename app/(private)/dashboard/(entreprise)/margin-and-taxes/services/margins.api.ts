import { readHttpError } from "@/core/http/http-errors"
import {
  DELETE_MANY_TRANSACTION_TYPES_MAX,
  DeleteManyTransactionTypesResultSchema,
  ManyTransactionTypesResultSchema,
  TransactionTypeCollectionSchema,
  TransactionTypeSchema,
  type CreateTransactionTypeDto,
  type ListTransactionTypesDto,
  type UpdateTransactionTypeDto,
} from "@/features/transaction-types/dto/schema"
import { toQueryString } from "@/lib/query-string"
import { sendInBatches } from "@/lib/send-in-batches"

// Une marge est un type de transaction : la collection se lit au pluriel, une marge se crée, se
// modifie et se supprime au singulier (`app/api/v1/(transaction-types)`).
const COLLECTION_URL = "/api/v1/transaction-types"
const ITEM_URL = "/api/v1/transaction-type"
const ZONE_URL = `${COLLECTION_URL}/zone`
const JSON_HEADERS = { "Content-Type": "application/json" }

// Sans `query`, l'API applique ses valeurs par défaut : première page, 25 lignes, les plus
// récentes d'abord. `signal` annule la requête quand TanStack Query n'en a plus besoin.
export const fetchMarginCollectionApi = async (
  query: ListTransactionTypesDto = {},
  signal?: AbortSignal
) => {
  const queryString = toQueryString(query)
  const response = await fetch(
    queryString ? `${COLLECTION_URL}?${queryString}` : COLLECTION_URL,
    { signal }
  )
  if (!response.ok) throw await readHttpError(response)
  return TransactionTypeCollectionSchema.parse(await response.json())
}

// Crée une marge : 201 avec la marge créée, 409 si son nom est déjà pris.
export const createMarginApi = async (input: CreateTransactionTypeDto) => {
  const response = await fetch(ITEM_URL, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return TransactionTypeSchema.parse(await response.json())
}

// Modifie une marge : seuls les champs envoyés changent (au moins un). L'id part dans l'URL, jamais
// dans le corps.
export const updateMarginApi = async (
  id: string,
  input: UpdateTransactionTypeDto
) => {
  const response = await fetch(`${ITEM_URL}/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return TransactionTypeSchema.parse(await response.json())
}

// Supprime une marge. L'API répond sans corps (204) ou lève : 404 si elle n'existe plus.
export const removeMarginApi = async (id: string): Promise<void> => {
  const response = await fetch(`${ITEM_URL}/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
  if (!response.ok) throw await readHttpError(response)
}

// Supprime plusieurs marges, résultat marge par marge : `success` liste les ids supprimés, `fail`
// les autres avec leur raison. Un échec partiel ne lève pas ; seule une demande refusée
// (permission, sélection vide) lève.
export const removeMarginsApi = (ids: string[]) =>
  sendInBatches(ids, DELETE_MANY_TRANSACTION_TYPES_MAX, async (batch) => {
    const response = await fetch(COLLECTION_URL, {
      method: "DELETE",
      headers: JSON_HEADERS,
      body: JSON.stringify({ ids: batch }),
    })
    if (!response.ok) throw await readHttpError(response)
    return DeleteManyTransactionTypesResultSchema.parse(await response.json())
  })

// Affecte plusieurs marges au même secteur (`zoneId`), ou les en détache (`null`), résultat marge par marge :
// `success` liste les ids modifiés, `fail` les autres avec leur raison. Un échec partiel ne lève pas ; une
// demande refusée (permission, secteur inconnu, sélection vide) lève. Pour une seule marge : `updateMarginApi`
// avec `{ zoneId }`.
export const setMarginsZoneApi = (ids: string[], zoneId: string | null) =>
  sendInBatches(ids, DELETE_MANY_TRANSACTION_TYPES_MAX, async (batch) => {
    const response = await fetch(ZONE_URL, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ ids: batch, zoneId }),
    })
    if (!response.ok) throw await readHttpError(response)
    return ManyTransactionTypesResultSchema.parse(await response.json())
  })
