import { readHttpError } from "@/core/http/http-errors"
import {
  DELETE_MANY_LINKS_MAX,
  DeleteManyLinksResultSchema,
  LinkCollectionSchema,
  LinkFrameSchema,
  LinkSchema,
  type CreateLinkDto,
  type ListLinksDto,
} from "@/features/links/dto/schema"
import { toQueryString } from "@/lib/query-string"
import { sendInBatches } from "@/lib/send-in-batches"

import type { UpdateLinkInput } from "../types/link"

// Chaque fonction appelle l'API réelle. La collection se lit au pluriel, un lien se crée, se lit,
// se modifie et se supprime au singulier (`app/api/v1/(links)`).
const COLLECTION_URL = "/api/v1/links"
const ITEM_URL = "/api/v1/link"
const JSON_HEADERS = { "Content-Type": "application/json" }

const itemUrl = (id: string) => `${ITEM_URL}/${encodeURIComponent(id)}`

// Sans `query`, l'API applique ses valeurs par défaut : première page, 25 lignes, les liens
// publics d'abord. `signal` annule la requête quand TanStack Query n'en a plus besoin.
export const fetchLinkCollectionApi = async (
  query: ListLinksDto = {},
  signal?: AbortSignal
) => {
  const queryString = toQueryString(query)
  const response = await fetch(
    queryString ? `${COLLECTION_URL}?${queryString}` : COLLECTION_URL,
    { signal }
  )
  if (!response.ok) throw await readHttpError(response)
  return LinkCollectionSchema.parse(await response.json())
}

export const fetchLinkApi = async (id: string, signal?: AbortSignal) => {
  const response = await fetch(itemUrl(id), { signal })
  if (!response.ok) throw await readHttpError(response)
  return LinkSchema.parse(await response.json())
}

// Le lien s'affiche-t-il dans le navigateur intégré ? Le serveur lit les en-têtes de la page.
export const fetchLinkFrameApi = async (id: string, signal?: AbortSignal) => {
  const response = await fetch(`${itemUrl(id)}/frame`, { signal })
  if (!response.ok) throw await readHttpError(response)
  return LinkFrameSchema.parse(await response.json())
}

// L'API répond 201 avec le lien créé.
export const createLinkApi = async (input: CreateLinkDto) => {
  const response = await fetch(ITEM_URL, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return LinkSchema.parse(await response.json())
}

// L'id est dans l'URL, le reste dans le corps : seuls les champs envoyés changent.
export const updateLinkApi = async ({ id, ...input }: UpdateLinkInput) => {
  const response = await fetch(itemUrl(id), {
    method: "PATCH",
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return LinkSchema.parse(await response.json())
}

// Suppression d'un lien : l'API répond 204, sans corps, ou 404 s'il n'existe pas (ou plus).
export const removeLinkApi = async (id: string): Promise<void> => {
  const response = await fetch(itemUrl(id), { method: "DELETE" })
  if (!response.ok) throw await readHttpError(response)
}

// Suppression de plusieurs liens, résultat lien par lien : `success` liste les ids supprimés, `fail`
// les autres avec leur raison (un lien de l'agence en fait partie : il n'est jamais supprimé avec la
// sélection). Un échec partiel ne lève pas ; seule une demande refusée (permission, sélection vide)
// lève.
export const removeLinksApi = (ids: string[]) =>
  sendInBatches(ids, DELETE_MANY_LINKS_MAX, async (batch) => {
    const response = await fetch(COLLECTION_URL, {
      method: "DELETE",
      headers: JSON_HEADERS,
      body: JSON.stringify({ ids: batch }),
    })
    if (!response.ok) throw await readHttpError(response)
    return DeleteManyLinksResultSchema.parse(await response.json())
  })
