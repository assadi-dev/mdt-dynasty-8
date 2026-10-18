import { readHttpError } from "@/core/http/http-errors"
import {
  PropertyCategoryCollectionSchema,
  type ListPropertyCategoriesDto,
} from "@/features/property-categories/dto/schema"
import {
  PropertyTypeCollectionSchema,
  type ListPropertyTypesDto,
} from "@/features/property-types/dto/schema"
import { toQueryString } from "@/lib/query-string"

import { USE_PROPERTIES_MOCK } from "../mocks/properties.mock"
import { PropertyOptionsMock } from "../mocks/property-options.mock"

// Les listes de choix du formulaire d'un bien (types de propriété, catégories). Contrairement aux
// biens, leurs routes existent (`app/api/v1/(property-types)`, `(property-categories)`) : seul le
// drapeau des biens les ramène sur le mock, pour qu'un éditeur en simulation n'ait pas besoin de
// base.
const TYPES_URL = "/api/v1/property-types"
const CATEGORIES_URL = "/api/v1/property-categories"

export const fetchPropertyTypeCollectionApi = async (
  query: ListPropertyTypesDto = {},
  signal?: AbortSignal
) => {
  if (USE_PROPERTIES_MOCK) return PropertyOptionsMock.listTypes(query)
  const queryString = toQueryString(query)
  const response = await fetch(
    queryString ? `${TYPES_URL}?${queryString}` : TYPES_URL,
    { signal }
  )
  if (!response.ok) throw await readHttpError(response)
  return PropertyTypeCollectionSchema.parse(await response.json())
}

export const fetchPropertyCategoryCollectionApi = async (
  query: ListPropertyCategoriesDto = {},
  signal?: AbortSignal
) => {
  if (USE_PROPERTIES_MOCK) return PropertyOptionsMock.listCategories(query)
  const queryString = toQueryString(query)
  const response = await fetch(
    queryString ? `${CATEGORIES_URL}?${queryString}` : CATEGORIES_URL,
    { signal }
  )
  if (!response.ok) throw await readHttpError(response)
  return PropertyCategoryCollectionSchema.parse(await response.json())
}
