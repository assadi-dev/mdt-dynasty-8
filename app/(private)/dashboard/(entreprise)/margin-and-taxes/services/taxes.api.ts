import { readHttpError } from "@/core/http/http-errors"
import {
  DELETE_MANY_TAXES_MAX,
  DeleteManyTaxesResultSchema,
  TaxCollectionSchema,
  TaxSchema,
  type CreateTaxDto,
  type ListTaxesDto,
  type UpdateTaxDto,
} from "@/features/taxes/dto/schema"
import { toQueryString } from "@/lib/query-string"
import { sendInBatches } from "@/lib/send-in-batches"

// La collection se lit au pluriel ; une taxe se crée, se modifie et se supprime au singulier
// (`app/api/v1/(taxes)`).
const COLLECTION_URL = "/api/v1/taxes"
const ITEM_URL = "/api/v1/tax"
const JSON_HEADERS = { "Content-Type": "application/json" }

// Sans `query`, l'API applique ses valeurs par défaut : première page, 25 lignes, les plus
// récentes d'abord. `signal` annule la requête quand TanStack Query n'en a plus besoin.
export const fetchTaxCollectionApi = async (
  query: ListTaxesDto = {},
  signal?: AbortSignal
) => {
  const queryString = toQueryString(query)
  const response = await fetch(
    queryString ? `${COLLECTION_URL}?${queryString}` : COLLECTION_URL,
    { signal }
  )
  if (!response.ok) throw await readHttpError(response)
  return TaxCollectionSchema.parse(await response.json())
}

// Crée une taxe : 201 avec la taxe créée, 409 si son nom est déjà pris.
export const createTaxApi = async (input: CreateTaxDto) => {
  const response = await fetch(ITEM_URL, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return TaxSchema.parse(await response.json())
}

// Modifie une taxe : seuls les champs envoyés changent (au moins un) ; `description: null` efface
// la description. L'id part dans l'URL, jamais dans le corps.
export const updateTaxApi = async (id: string, input: UpdateTaxDto) => {
  const response = await fetch(`${ITEM_URL}/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return TaxSchema.parse(await response.json())
}

// Supprime une taxe. L'API répond sans corps (204) ou lève : 404 si elle n'existe plus.
export const removeTaxApi = async (id: string): Promise<void> => {
  const response = await fetch(`${ITEM_URL}/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
  if (!response.ok) throw await readHttpError(response)
}

// Supprime plusieurs taxes, résultat taxe par taxe : `success` liste les ids supprimés, `fail` les
// autres avec leur raison. Un échec partiel ne lève pas ; seule une demande refusée (permission,
// sélection vide) lève.
export const removeTaxesApi = (ids: string[]) =>
  sendInBatches(ids, DELETE_MANY_TAXES_MAX, async (batch) => {
    const response = await fetch(COLLECTION_URL, {
      method: "DELETE",
      headers: JSON_HEADERS,
      body: JSON.stringify({ ids: batch }),
    })
    if (!response.ok) throw await readHttpError(response)
    return DeleteManyTaxesResultSchema.parse(await response.json())
  })
