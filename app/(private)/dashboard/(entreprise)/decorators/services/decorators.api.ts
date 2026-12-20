import { readHttpError } from "@/core/http/http-errors"
import { S3_STORAGE_PREFIXES } from "@/core/storage"
import {
  DELETE_MANY_DECORATORS_MAX,
  DecoratorCollectionSchema,
  DecoratorSchema,
  DecoratorWorkListSchema,
  DeleteManyDecoratorsResultSchema,
  type CreateDecoratorDto,
  type ListDecoratorsDto,
  type UpdateDecoratorDto,
  type UpdateDecoratorPhotoDto,
} from "@/features/decorators/dto/schema"
import { toQueryString } from "@/lib/query-string"
import { sendInBatches } from "@/lib/send-in-batches"
import { uploadPictureApi } from "@/lib/upload-picture"

import { DecoratorsMock, USE_DECORATORS_MOCK } from "../mocks/decorators.mock"

// Chaque fonction appelle l'API réelle. Avec `NEXT_PUBLIC_USE_DECORATORS_MOCK=true`, `USE_DECORATORS_MOCK` la
// remplace par des données fictives (`mocks/decorators.mock.ts`) ; les deux voies renvoient la même forme.
//
// La collection se lit et se supprime au pluriel, un décorateur se crée, se lit, se modifie et se supprime
// au singulier (`app/api/v1/(decorators)`). La photo a sa propre route : elle se pose après les champs.
const COLLECTION_URL = "/api/v1/decorators"
const ITEM_URL = "/api/v1/decorator"
const JSON_HEADERS = { "Content-Type": "application/json" }

const itemUrl = (id: string) => `${ITEM_URL}/${encodeURIComponent(id)}`

// Sans `query`, l'API applique ses valeurs par défaut : première page, 25 lignes, les plus récents
// d'abord. `signal` annule la requête quand TanStack Query n'en a plus besoin.
export const fetchDecoratorCollectionApi = async (
  query: ListDecoratorsDto = {},
  signal?: AbortSignal
) => {
  if (USE_DECORATORS_MOCK) return DecoratorsMock.list(query)
  const queryString = toQueryString(query)
  const response = await fetch(
    queryString ? `${COLLECTION_URL}?${queryString}` : COLLECTION_URL,
    { signal }
  )
  if (!response.ok) throw await readHttpError(response)
  return DecoratorCollectionSchema.parse(await response.json())
}

// La fiche d'un décorateur (panneau de détail, `decorator:read`) : NotFound s'il n'existe pas (ou plus).
export const fetchDecoratorApi = async (id: string, signal?: AbortSignal) => {
  if (USE_DECORATORS_MOCK) return DecoratorsMock.get(id)
  const response = await fetch(itemUrl(id), { signal })
  if (!response.ok) throw await readHttpError(response)
  return DecoratorSchema.parse(await response.json())
}

// Les réalisations d'un décorateur, dans l'ordre (`decorator:read`) : NotFound s'il n'existe pas (ou plus).
export const fetchDecoratorWorksApi = async (
  id: string,
  signal?: AbortSignal
) => {
  if (USE_DECORATORS_MOCK) return DecoratorsMock.listWorks(id)
  const response = await fetch(`${itemUrl(id)}/works`, { signal })
  if (!response.ok) throw await readHttpError(response)
  return DecoratorWorkListSchema.parse(await response.json())
}

// L'API répond 201 avec le décorateur créé. La photo, facultative, se pose par `updateDecoratorPhotoApi`.
export const createDecoratorApi = async (input: CreateDecoratorDto) => {
  if (USE_DECORATORS_MOCK) return DecoratorsMock.create(input)
  const response = await fetch(ITEM_URL, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return DecoratorSchema.parse(await response.json())
}

// L'id est dans l'URL, le reste dans le corps : seuls les champs envoyés changent (la photo n'en fait pas
// partie).
export const updateDecoratorApi = async (
  id: string,
  input: UpdateDecoratorDto
) => {
  if (USE_DECORATORS_MOCK) return DecoratorsMock.update(id, input)
  const response = await fetch(itemUrl(id), {
    method: "PATCH",
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return DecoratorSchema.parse(await response.json())
}

// Pose une photo déjà envoyée (`photoId` : l'id du média rendu par la route d'envoi) ou la retire (`null`).
export const updateDecoratorPhotoApi = async (
  id: string,
  input: UpdateDecoratorPhotoDto
) => {
  if (USE_DECORATORS_MOCK) return DecoratorsMock.updatePhoto(id, input)
  const response = await fetch(`${itemUrl(id)}/photo`, {
    method: "PATCH",
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return DecoratorSchema.parse(await response.json())
}

// Envoie la photo (déjà recadrée) vers le stockage, dans `photos/decorators/`, et rend l'id du média créé, celui que `photoId` attend à la
// création (`createDecoratorApi`) ou à `updateDecoratorPhotoApi`. Lève si l'envoi est refusé (format, taille).
export const uploadDecoratorPhotoApi = async (
  file: File,
  signal?: AbortSignal
) => {
  if (USE_DECORATORS_MOCK) return DecoratorsMock.uploadPhoto(file)
  return uploadPictureApi(file, S3_STORAGE_PREFIXES.decoratorPictures, signal)
}

// Suppression d'un décorateur : l'API répond 204, sans corps, ou 404 s'il n'existe pas (ou plus).
export const removeDecoratorApi = async (id: string): Promise<void> => {
  if (USE_DECORATORS_MOCK) return DecoratorsMock.remove(id)
  const response = await fetch(itemUrl(id), { method: "DELETE" })
  if (!response.ok) throw await readHttpError(response)
}

// Suppression de plusieurs décorateurs, résultat décorateur par décorateur : `success` liste les ids
// supprimés, `fail` les autres avec leur raison. Un échec partiel ne lève pas ; seule une demande refusée
// (permission, sélection vide) lève.
export const removeDecoratorsApi = (ids: string[]) =>
  sendInBatches(ids, DELETE_MANY_DECORATORS_MAX, async (batch) => {
    if (USE_DECORATORS_MOCK) return DecoratorsMock.removeMany({ ids: batch })
    const response = await fetch(COLLECTION_URL, {
      method: "DELETE",
      headers: JSON_HEADERS,
      body: JSON.stringify({ ids: batch }),
    })
    if (!response.ok) throw await readHttpError(response)
    return DeleteManyDecoratorsResultSchema.parse(await response.json())
  })
