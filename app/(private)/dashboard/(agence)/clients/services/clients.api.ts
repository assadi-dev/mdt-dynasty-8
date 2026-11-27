import { readHttpError } from "@/core/http/http-errors"
import {
  DELETE_MANY_CLIENTS_MAX,
  ClientCollectionSchema,
  ClientSchema,
  DeleteManyClientsResultSchema,
  ManyClientsResultSchema,
  type CreateClientDto,
  type DeclareDeathManyClientsDto,
  type ListClientsDto,
} from "@/features/clients/dto/schema"
import { toQueryString } from "@/lib/query-string"
import { sendInBatches } from "@/lib/send-in-batches"

import { ClientsMock, USE_CLIENTS_MOCK } from "../mocks/clients.mock"
import type { UpdateClientInput } from "../types/client"

// Chaque fonction appelle l'API réelle. Avec `NEXT_PUBLIC_USE_CLIENTS_MOCK=true` (et dans les
// tests), `USE_CLIENTS_MOCK` la remplace par des données fictives (`mocks/clients.mock.ts`) ; les
// deux voies renvoient la même forme.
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
export const removeClientsApi = (ids: string[]) =>
  sendInBatches(ids, DELETE_MANY_CLIENTS_MAX, async (batch) => {
    if (USE_CLIENTS_MOCK) return ClientsMock.removeMany({ ids: batch })
    const response = await fetch(COLLECTION_URL, {
      method: "DELETE",
      headers: JSON_HEADERS,
      body: JSON.stringify({ ids: batch }),
    })
    if (!response.ok) throw await readHttpError(response)
    return DeleteManyClientsResultSchema.parse(await response.json())
  })

// Déclare le décès de plusieurs clients (`isDead: true`) ou le retire (`false`), résultat client
// par client comme la suppression multiple : un échec partiel ne lève pas, seule une demande
// refusée (permission, sélection vide) lève. Route dédiée : `POST /api/v1/clients/death`.
export const declareClientsDeathApi = (input: DeclareDeathManyClientsDto) =>
  sendInBatches(input.ids, DELETE_MANY_CLIENTS_MAX, async (ids) => {
    if (USE_CLIENTS_MOCK) return ClientsMock.declareDeathMany({ ...input, ids })
    const response = await fetch(`${COLLECTION_URL}/death`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ ...input, ids }),
    })
    if (!response.ok) throw await readHttpError(response)
    return ManyClientsResultSchema.parse(await response.json())
  })
