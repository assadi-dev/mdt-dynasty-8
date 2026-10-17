import { readHttpError } from "@/core/http/http-errors"
import {
  ClientCollectionSchema,
  ClientSchema,
  DeleteManyClientsResultSchema,
  type CreateClientDto,
  type ListClientsDto,
} from "@/features/clients/dto/schema"
import { toQueryString } from "@/lib/query-string"

import { ClientsMock, USE_CLIENTS_MOCK } from "../mocks/clients.mock"
import type { UpdateClientInput } from "../types/client"

// Tant que `USE_CLIENTS_MOCK` est vrai (`mocks/clients.mock.ts`), chaque fonction répond avec des
// données fictives au lieu d'appeler l'API ; les deux voies renvoient la même forme. Passer à
// l'API réelle : mettre le drapeau à `false`, puis supprimer `mocks/` et les `if`.
//
// La collection se lit et se supprime au pluriel, un client se crée, se lit, se modifie et se
// supprime au singulier (`app/api/v1/(clients)`).
const COLLECTION_URL = "/api/v1/clients"
const ITEM_URL = "/api/v1/client"
const JSON_HEADERS = { "Content-Type": "application/json" }

const itemUrl = (id: string) => `${ITEM_URL}/${encodeURIComponent(id)}`

// Sans `query`, l'API applique ses valeurs par défaut : première page, 25 lignes, les plus
// récents d'abord. `signal` annule la requête quand TanStack Query n'en a plus besoin.
export const fetchClientCollectionApi = async (
  query: ListClientsDto = {},
  signal?: AbortSignal
) => {
  if (USE_CLIENTS_MOCK) return ClientsMock.list(query)
  const queryString = toQueryString(query)
  const response = await fetch(
    queryString ? `${COLLECTION_URL}?${queryString}` : COLLECTION_URL,
    { signal }
  )
  if (!response.ok) throw await readHttpError(response)
  return ClientCollectionSchema.parse(await response.json())
}

export const fetchClientApi = async (id: string, signal?: AbortSignal) => {
  if (USE_CLIENTS_MOCK) return ClientsMock.get(id)
  const response = await fetch(itemUrl(id), { signal })
  if (!response.ok) throw await readHttpError(response)
  return ClientSchema.parse(await response.json())
}

// L'API répond 201 avec le client créé.
export const createClientApi = async (input: CreateClientDto) => {
  if (USE_CLIENTS_MOCK) return ClientsMock.create(input)
  const response = await fetch(ITEM_URL, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return ClientSchema.parse(await response.json())
}

// L'id est dans l'URL, le reste dans le corps : seuls les champs envoyés changent.
export const updateClientApi = async ({ id, ...input }: UpdateClientInput) => {
  if (USE_CLIENTS_MOCK) return ClientsMock.update(id, input)
  const response = await fetch(itemUrl(id), {
    method: "PATCH",
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return ClientSchema.parse(await response.json())
}

// Suppression d'un client : l'API répond 204, sans corps, ou 404 s'il n'existe pas (ou plus).
export const removeClientApi = async (id: string): Promise<void> => {
  if (USE_CLIENTS_MOCK) return ClientsMock.remove(id)
  const response = await fetch(itemUrl(id), { method: "DELETE" })
  if (!response.ok) throw await readHttpError(response)
}

// Suppression de plusieurs clients, résultat client par client : `success` liste les ids
// supprimés, `fail` les autres avec leur raison. Un échec partiel ne lève pas ; seule une
// demande refusée (permission, sélection vide) lève.
export const removeClientsApi = async (ids: string[]) => {
  if (USE_CLIENTS_MOCK) return ClientsMock.removeMany({ ids })
  const response = await fetch(COLLECTION_URL, {
    method: "DELETE",
    headers: JSON_HEADERS,
    body: JSON.stringify({ ids }),
  })
  if (!response.ok) throw await readHttpError(response)
  return DeleteManyClientsResultSchema.parse(await response.json())
}
