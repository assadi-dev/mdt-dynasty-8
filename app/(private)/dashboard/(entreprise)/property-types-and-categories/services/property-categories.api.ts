import { readHttpError } from "@/core/http/http-errors"
import {
  DELETE_MANY_PROPERTY_CATEGORIES_MAX,
  DeleteManyPropertyCategoriesResultSchema,
  ManyPropertyCategoriesResultSchema,
  PropertyCategorySchema,
  type CreatePropertyCategoryDto,
  type UpdatePropertyCategoryDto,
} from "@/features/property-categories/dto/schema"
import { sendInBatches } from "@/lib/send-in-batches"

// La lecture de la liste est celle de la page Biens (`fetchPropertyCategoryCollectionApi`) : même route,
// mêmes clés de requête. Ici, les écritures. La collection se supprime au pluriel ; une catégorie se crée,
// se modifie et se supprime au singulier (`app/api/v1/(property-categories)`).
const COLLECTION_URL = "/api/v1/property-categories"
const ITEM_URL = "/api/v1/property-category"
const JSON_HEADERS = { "Content-Type": "application/json" }

// Crée une catégorie : 201 avec la catégorie créée, 409 si son nom est déjà pris.
export const createPropertyCategoryApi = async (
  input: CreatePropertyCategoryDto
) => {
  const response = await fetch(ITEM_URL, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return PropertyCategorySchema.parse(await response.json())
}

// Modifie une catégorie : seuls les champs envoyés changent (au moins un). L'id part dans l'URL, jamais
// dans le corps.
export const updatePropertyCategoryApi = async (
  id: string,
  input: UpdatePropertyCategoryDto
) => {
  const response = await fetch(`${ITEM_URL}/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return PropertyCategorySchema.parse(await response.json())
}

// Supprime une catégorie. L'API répond sans corps (204) ou lève : 404 si elle n'existe plus.
export const removePropertyCategoryApi = async (id: string): Promise<void> => {
  const response = await fetch(`${ITEM_URL}/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
  if (!response.ok) throw await readHttpError(response)
}

// Supprime plusieurs catégories, résultat catégorie par catégorie : `success` liste les ids supprimés,
// `fail` les autres avec leur raison. Un échec partiel ne lève pas ; seule une demande refusée
// (permission, sélection vide) lève.
export const removePropertyCategoriesApi = (ids: string[]) =>
  sendInBatches(ids, DELETE_MANY_PROPERTY_CATEGORIES_MAX, async (batch) => {
    const response = await fetch(COLLECTION_URL, {
      method: "DELETE",
      headers: JSON_HEADERS,
      body: JSON.stringify({ ids: batch }),
    })
    if (!response.ok) throw await readHttpError(response)
    return DeleteManyPropertyCategoriesResultSchema.parse(await response.json())
  })

// Rend plusieurs catégories visibles dans le catalogue (`isVisible: true`) ou les masque (`false`), résultat
// catégorie par catégorie : `success` liste les ids mis à jour, `fail` les autres avec leur raison. Un échec
// partiel ne lève pas ; seule une demande refusée (permission, sélection vide) lève.
export const setPropertyCategoriesVisibilityApi = (
  ids: string[],
  isVisible: boolean
) =>
  sendInBatches(ids, DELETE_MANY_PROPERTY_CATEGORIES_MAX, async (batch) => {
    const response = await fetch(`${COLLECTION_URL}/visibility`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ ids: batch, isVisible }),
    })
    if (!response.ok) throw await readHttpError(response)
    return ManyPropertyCategoriesResultSchema.parse(await response.json())
  })
