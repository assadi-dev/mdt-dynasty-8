import { readHttpError } from "@/core/http/http-errors"
import {
  PropertyTypeCollectionSchema,
  type ListPropertyTypesDto,
} from "@/features/property-types/dto/schema"
import { toQueryString } from "@/lib/query-string"

import { USE_PROPERTIES_MOCK } from "../mocks/properties.mock"
import { PropertyOptionsMock } from "../mocks/property-options.mock"

// La liste de choix du formulaire d'un bien (les types de propriété). Contrairement aux biens, sa
// route existe (`app/api/v1/(property-types)`) : seul le drapeau des biens la ramène sur le mock,
// pour qu'un éditeur en simulation n'ait pas besoin de base.
const TYPES_URL = "/api/v1/property-types"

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
