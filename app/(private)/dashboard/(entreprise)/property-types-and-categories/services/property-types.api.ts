import { readHttpError } from "@/core/http/http-errors"
import {
  DELETE_MANY_PROPERTY_TYPES_MAX,
  DeleteManyPropertyTypesResultSchema,
  ManyPropertyTypesResultSchema,
  PropertyTypeSchema,
  type CreatePropertyTypeDto,
  type UpdatePropertyTypeDto,
} from "@/features/property-types/dto/schema"
import { sendInBatches } from "@/lib/send-in-batches"

// La lecture de la liste est celle de la page Biens (`fetchPropertyTypeCollectionApi`) : même route, mêmes
// clés de requête. Ici, les écritures. La collection se supprime au pluriel ; un type se crée, se modifie et
// se supprime au singulier (`app/api/v1/(property-types)`).
const COLLECTION_URL = "/api/v1/property-types"
const ITEM_URL = "/api/v1/property-type"
const JSON_HEADERS = { "Content-Type": "application/json" }

// Crée un type : 201 avec le type créé, 409 si son nom est déjà pris.
export const createPropertyTypeApi = async (input: CreatePropertyTypeDto) => {
  const response = await fetch(ITEM_URL, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return PropertyTypeSchema.parse(await response.json())
}

// Modifie un type : seuls les champs envoyés changent (au moins un). L'id part dans l'URL, jamais dans
// le corps.
export const updatePropertyTypeApi = async (
  id: string,
  input: UpdatePropertyTypeDto
) => {
  const response = await fetch(`${ITEM_URL}/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return PropertyTypeSchema.parse(await response.json())
}

// Supprime un type. L'API répond sans corps (204) ou lève : 404 s'il n'existe plus.
export const removePropertyTypeApi = async (id: string): Promise<void> => {
  const response = await fetch(`${ITEM_URL}/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
  if (!response.ok) throw await readHttpError(response)
}

// Supprime plusieurs types, résultat type par type : `success` liste les ids supprimés, `fail` les autres
// avec leur raison. Un échec partiel ne lève pas ; seule une demande refusée (permission, sélection vide)
// lève.
export const removePropertyTypesApi = (ids: string[]) =>
  sendInBatches(ids, DELETE_MANY_PROPERTY_TYPES_MAX, async (batch) => {
    const response = await fetch(COLLECTION_URL, {
      method: "DELETE",
      headers: JSON_HEADERS,
      body: JSON.stringify({ ids: batch }),
    })
    if (!response.ok) throw await readHttpError(response)
    return DeleteManyPropertyTypesResultSchema.parse(await response.json())
  })

// Rend plusieurs types visibles dans le catalogue (`isVisible: true`) ou les masque (`false`), résultat type
// par type : `success` liste les ids mis à jour, `fail` les autres avec leur raison. Un échec partiel ne lève
// pas ; seule une demande refusée (permission, sélection vide) lève.
export const setPropertyTypesVisibilityApi = (
  ids: string[],
  isVisible: boolean
) =>
  sendInBatches(ids, DELETE_MANY_PROPERTY_TYPES_MAX, async (batch) => {
    const response = await fetch(`${COLLECTION_URL}/visibility`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ ids: batch, isVisible }),
    })
    if (!response.ok) throw await readHttpError(response)
    return ManyPropertyTypesResultSchema.parse(await response.json())
  })
