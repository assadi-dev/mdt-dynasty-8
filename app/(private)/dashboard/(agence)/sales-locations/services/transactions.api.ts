import { readHttpError } from "@/core/http/http-errors"
import {
  MANY_TRANSACTIONS_MAX,
  ManyTransactionsResultSchema,
  TransactionCollectionSchema,
  TransactionSchema,
  type CreateTransactionDto,
  type ListTransactionsDto,
  type SetStatusManyTransactionsDto,
  type UpdateTransactionDto,
} from "@/features/transactions/dto/schema"
import { toQueryString } from "@/lib/query-string"
import { sendInBatches } from "@/lib/send-in-batches"

// La collection se lit et se supprime au pluriel, une location ou vente se supprime au singulier
// (`app/api/v1/(transactions)`).
const COLLECTION_URL = "/api/v1/transactions"
const ITEM_URL = "/api/v1/transaction"
const JSON_HEADERS = { "Content-Type": "application/json" }

// Sans `query`, l'API applique ses valeurs par défaut : première page, 25 lignes, les plus récentes
// d'abord. `signal` annule la requête quand TanStack Query n'en a plus besoin.
export const fetchTransactionCollectionApi = async (
  query: ListTransactionsDto = {},
  signal?: AbortSignal
) => {
  const queryString = toQueryString(query)
  const response = await fetch(
    queryString ? `${COLLECTION_URL}?${queryString}` : COLLECTION_URL,
    { signal }
  )
  if (!response.ok) throw await readHttpError(response)
  return TransactionCollectionSchema.parse(await response.json())
}

// Enregistre une location ou vente. L'API recalcule le prix (marge, taxes, total) : le corps ne porte que les
// choix de l'employé. Elle répond 201 avec la transaction enregistrée.
export const createTransactionApi = async (dto: CreateTransactionDto) => {
  const response = await fetch(ITEM_URL, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(dto),
  })
  if (!response.ok) throw await readHttpError(response)
  return TransactionSchema.parse(await response.json())
}

// Modifie le statut, les clés ou la facture d'une location ou vente : seuls les champs envoyés changent.
export const updateTransactionApi = async (
  id: string,
  dto: UpdateTransactionDto
) => {
  const response = await fetch(`${ITEM_URL}/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: JSON_HEADERS,
    body: JSON.stringify(dto),
  })
  if (!response.ok) throw await readHttpError(response)
  return TransactionSchema.parse(await response.json())
}

// Supprime une location ou vente. L'API répond sans corps (204) ou lève : 404 si elle n'existe plus.
export const removeTransactionApi = async (id: string): Promise<void> => {
  const response = await fetch(`${ITEM_URL}/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
  if (!response.ok) throw await readHttpError(response)
}

// Supprime plusieurs locations ou ventes, résultat une par une : `success` liste les ids supprimés,
// `fail` les autres avec leur raison. Un échec partiel ne lève pas ; seule une demande refusée
// (permission, sélection vide) lève.
export const removeTransactionsApi = (ids: string[]) =>
  sendInBatches(ids, MANY_TRANSACTIONS_MAX, async (batch) => {
    const response = await fetch(COLLECTION_URL, {
      method: "DELETE",
      headers: JSON_HEADERS,
      body: JSON.stringify({ ids: batch }),
    })
    if (!response.ok) throw await readHttpError(response)
    return ManyTransactionsResultSchema.parse(await response.json())
  })

// Donne le même statut à plusieurs locations ou ventes, résultat une par une, comme la suppression multiple.
export const setTransactionsStatusApi = async (
  dto: SetStatusManyTransactionsDto
) => {
  const response = await fetch(`${COLLECTION_URL}/status`, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(dto),
  })
  if (!response.ok) throw await readHttpError(response)
  return ManyTransactionsResultSchema.parse(await response.json())
}
