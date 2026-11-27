import { PROPERTY } from "@/constants/property"
import { readHttpError } from "@/core/http/http-errors"
import { S3_STORAGE_PREFIXES } from "@/core/storage"
import {
  DELETE_MANY_PROPERTIES_MAX,
  DeleteManyPropertiesResultSchema,
  ManyPropertiesResultSchema,
  PropertyCollectionSchema,
  PropertyOptionGroupsSchema,
  PropertySchema,
  type CreatePropertyDto,
  type ListPropertiesDto,
  type SetAvailableManyPropertiesDto,
  type SetOnlineManyPropertiesDto,
} from "@/features/properties/dto/schema"
import type { PropertyPhotoInput } from "@/features/property-photos/dto/schema"
import { UploadPicturesResultSchema } from "@/features/uploads/dto/schema"
import { userFacingMessage } from "@/lib/http-error-message"
import { mapWithLimit } from "@/lib/map-with-limit"
import { toQueryString } from "@/lib/query-string"
import { sendInBatches } from "@/lib/send-in-batches"

import { PropertiesMock, USE_PROPERTIES_MOCK } from "../mocks/properties.mock"
import type { PhotoUploadOutcome, UpdatePropertyInput } from "../types/property"

// Chaque fonction appelle l'API réelle. Dans les tests seulement (`USE_PROPERTIES_MOCK`), elle est
// remplacée par des données fictives (`mocks/properties.mock.ts`). Les deux voies renvoient la même forme.
//
// La collection se lit au pluriel, un bien se crée, se lit, se modifie et se supprime au singulier
// (`app/api/v1/(properties)`, `convention-api.md` §4).
const COLLECTION_URL = "/api/v1/properties"
const AVAILABLE_COLLECTION_URL = "/api/v1/available-properties"
const OPTIONS_URL = "/api/v1/property-options"
const ITEM_URL = "/api/v1/property"
const JSON_HEADERS = { "Content-Type": "application/json" }
// Les photos partent vers le stockage, une requête par photo : un refus ne touche que la sienne, et la
// réponse dit à quelle photo elle répond sans avoir à les apparier.
const UPLOAD_URL = `/api/v1/upload/pictures?prefix=${S3_STORAGE_PREFIXES.propertyPictures}`
// Combien de photos partent en même temps.
const UPLOAD_CONCURRENCY = 3

const itemUrl = (id: string) => `${ITEM_URL}/${encodeURIComponent(id)}`

// Sans `query`, l'API applique ses valeurs par défaut : première page, 25 lignes, les plus récents
// d'abord. `signal` annule la requête quand TanStack Query n'en a plus besoin.
export const fetchPropertyCollectionApi = async (
  query: ListPropertiesDto = {},
  signal?: AbortSignal
) => {
  if (USE_PROPERTIES_MOCK) return PropertiesMock.list(query)
  const queryString = toQueryString(query)
  const response = await fetch(
    queryString ? `${COLLECTION_URL}?${queryString}` : COLLECTION_URL,
    { signal }
  )
  if (!response.ok) throw await readHttpError(response)
  return PropertyCollectionSchema.parse(await response.json())
}

// La liste de la page « Biens disponibles » (`GET /api/v1/available-properties`, `available-properties:read`) :
// mêmes paramètres et même réponse que la liste complète, tous les biens quel que soit leur état ; `isOnline` est
// ignoré par l'API.
export const fetchAvailablePropertyCollectionApi = async (
  query: ListPropertiesDto = {},
  signal?: AbortSignal
) => {
  if (USE_PROPERTIES_MOCK) {
    return PropertiesMock.list({ ...query, isOnline: undefined })
  }
  const queryString = toQueryString(query)
  const response = await fetch(
    queryString
      ? `${AVAILABLE_COLLECTION_URL}?${queryString}`
      : AVAILABLE_COLLECTION_URL,
    { signal }
  )
  if (!response.ok) throw await readHttpError(response)
  return PropertyCollectionSchema.parse(await response.json())
}

// La liste de choix des biens du formulaire d'une location / vente (`GET /api/v1/property-options`,
// `property:read`) : les biens en ligne, groupés par catégorie. Pas de paramètre ni de pagination.
export const fetchPropertyOptionsApi = async (signal?: AbortSignal) => {
  if (USE_PROPERTIES_MOCK) return PropertiesMock.options()
  const response = await fetch(OPTIONS_URL, { signal })
  if (!response.ok) throw await readHttpError(response)
  return PropertyOptionGroupsSchema.parse(await response.json())
}

export const fetchPropertyApi = async (id: string, signal?: AbortSignal) => {
  if (USE_PROPERTIES_MOCK) return PropertiesMock.get(id)
  const response = await fetch(itemUrl(id), { signal })
  if (!response.ok) throw await readHttpError(response)
  return PropertySchema.parse(await response.json())
}

// L'API répond 201 avec le bien créé.
export const createPropertyApi = async (input: CreatePropertyDto) => {
  if (USE_PROPERTIES_MOCK) return PropertiesMock.create(input)
  const response = await fetch(ITEM_URL, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return PropertySchema.parse(await response.json())
}

// L'id est dans l'URL, le reste dans le corps : seuls les champs envoyés changent.
export const updatePropertyApi = async ({
  id,
  ...input
}: UpdatePropertyInput) => {
  if (USE_PROPERTIES_MOCK) return PropertiesMock.update(id, input)
  const response = await fetch(itemUrl(id), {
    method: "PATCH",
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return PropertySchema.parse(await response.json())
}

// Suppression d'un bien : l'API répond 204, sans corps, ou 404 s'il n'existe pas (ou plus).
export const removePropertyApi = async (id: string): Promise<void> => {
  if (USE_PROPERTIES_MOCK) return PropertiesMock.remove(id)
  const response = await fetch(itemUrl(id), { method: "DELETE" })
  if (!response.ok) throw await readHttpError(response)
}

// Suppression de plusieurs biens : l'API répond bien par bien (200), `success` les ids supprimés, `fail` les
// autres avec leur raison. Un échec partiel ne lève pas ; seule une demande refusée (permission, sélection
// vide) lève.
export const removePropertiesApi = (ids: string[]) =>
  sendInBatches(ids, DELETE_MANY_PROPERTIES_MAX, async (batch) => {
    if (USE_PROPERTIES_MOCK) return PropertiesMock.removeMany({ ids: batch })
    const response = await fetch(COLLECTION_URL, {
      method: "DELETE",
      headers: JSON_HEADERS,
      body: JSON.stringify({ ids: batch }),
    })
    if (!response.ok) throw await readHttpError(response)
    return DeleteManyPropertiesResultSchema.parse(await response.json())
  })

// Rendre plusieurs biens disponibles ou indisponibles (`POST /api/v1/properties/available`), ou les mettre en
// ligne ou les retirer du catalogue (`POST /api/v1/properties/online`). Même contrat que la suppression
// multiple : bien par bien, un échec partiel (bien introuvable, bien sans photo qu'on met en ligne) ne lève pas ;
// seule une demande refusée lève.
const postMany = async (path: string, body: unknown) => {
  const response = await fetch(`${COLLECTION_URL}/${path}`, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(body),
  })
  if (!response.ok) throw await readHttpError(response)
  return ManyPropertiesResultSchema.parse(await response.json())
}

export const setPropertiesAvailableApi = (
  input: SetAvailableManyPropertiesDto
) =>
  sendInBatches(input.ids, DELETE_MANY_PROPERTIES_MAX, async (ids) => {
    if (USE_PROPERTIES_MOCK) {
      return PropertiesMock.setAvailableMany({ ...input, ids })
    }
    return postMany("available", { ...input, ids })
  })

export const setPropertiesOnlineApi = (input: SetOnlineManyPropertiesDto) =>
  sendInBatches(input.ids, DELETE_MANY_PROPERTIES_MAX, async (ids) => {
    if (USE_PROPERTIES_MOCK) {
      return PropertiesMock.setOnlineMany({ ...input, ids })
    }
    return postMany("online", { ...input, ids })
  })

// Le fichier d'une photo du formulaire. Uppy ne garde pas les fichiers (`usePhotoIntake` ne retient qu'un
// aperçu `blob:`) : le contenu se relit depuis l'aperçu, qui vit tant que la photo est dans la liste.
async function toFile(photo: PropertyPhotoInput) {
  if (!photo.url) throw new Error("Photo sans aperçu.")
  const blob = await (await fetch(photo.url)).blob()
  return new File([blob], photo.name ?? photo.id, { type: blob.type })
}

// Envoie une photo. Ne lève jamais : son échec est rendu comme une valeur, pour que les autres photos
// partent quand même et que l'appelant sache lesquelles ont échoué. Un refus de l'API (4xx) dit sa
// raison ; une panne serveur ou réseau reste générique (`userFacingMessage`). Le serveur a déjà créé la
// ligne `medias` quand il répond « écrit » : `id` est celui du média.
async function uploadPhoto(
  photo: PropertyPhotoInput,
  signal?: AbortSignal
): Promise<PhotoUploadOutcome> {
  const T = PROPERTY.photosUpload
  let file: File
  try {
    file = await toFile(photo)
  } catch {
    return { ok: false, reason: T.unreadable }
  }

  try {
    const form = new FormData()
    form.append("file", file)
    const response = await fetch(UPLOAD_URL, {
      method: "POST",
      body: form,
      signal,
    })
    if (!response.ok) throw await readHttpError(response)
    const { success, fail } = UploadPicturesResultSchema.parse(
      await response.json()
    )
    const stored = success[0]
    if (stored) return { ok: true, mediaId: stored.id }
    return { ok: false, reason: fail[0]?.reason ?? T.unknown }
  } catch (error) {
    return { ok: false, reason: userFacingMessage(error) ?? T.unknown }
  }
}

// Envoie les photos locales d'un nouveau bien, `UPLOAD_CONCURRENCY` à la fois, et rend le sort de chacune
// dans l'ordre reçu. Ne lève pas : c'est à l'appelant de décider quoi faire des échecs.
export const uploadPhotosApi = async (
  photos: PropertyPhotoInput[],
  signal?: AbortSignal
): Promise<PhotoUploadOutcome[]> => {
  if (USE_PROPERTIES_MOCK) return PropertiesMock.uploadPhotos(photos)
  return mapWithLimit(photos, UPLOAD_CONCURRENCY, (photo) =>
    uploadPhoto(photo, signal)
  )
}
