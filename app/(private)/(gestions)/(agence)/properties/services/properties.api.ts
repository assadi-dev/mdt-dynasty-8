import { readHttpError } from "@/core/http/http-errors"
import {
  PropertySchema,
  type CreatePropertyDto,
} from "@/features/properties/dto/schema"

import { PropertiesMock, USE_PROPERTIES_MOCK } from "../mocks/properties.mock"
import type { UpdatePropertyInput } from "../types/property"

// Chaque fonction vise l'API réelle, qui n'existe pas encore : tant que `USE_PROPERTIES_MOCK`
// l'emporte (par défaut, et dans les tests), elle est remplacée par des données fictives
// (`mocks/properties.mock.ts`). Les deux voies renvoient la même forme ; passer à l'API réelle ne
// touche que ce fichier et ce dossier de mocks.
//
// Un bien se crée, se lit, se modifie et se supprime au singulier (`app/api/v1/(properties)`,
// `convention-api.md` §4). La lecture de la collection viendra avec la liste.
const ITEM_URL = "/api/v1/property"
const JSON_HEADERS = { "Content-Type": "application/json" }

const itemUrl = (id: string) => `${ITEM_URL}/${encodeURIComponent(id)}`

// `signal` annule la requête quand TanStack Query n'en a plus besoin.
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
