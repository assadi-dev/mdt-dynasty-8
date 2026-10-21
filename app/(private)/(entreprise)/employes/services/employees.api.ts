import { readHttpError } from "@/core/http/http-errors"
import {
  EmployeeCollectionSchema,
  EmployeeGradesSchema,
  type ListEmployeesDto,
} from "@/features/employees/dto/schema"
import { toQueryString } from "@/lib/query-string"

// La collection se lit au pluriel ; un employé se crée et se lit au singulier
// (`app/api/v1/(employees)`).
const COLLECTION_URL = "/api/v1/employees"

// Sans `query`, l'API applique ses valeurs par défaut : première page, 25 lignes, les plus
// récents d'abord. `signal` annule la requête quand TanStack Query n'en a plus besoin.
export const fetchEmployeeCollectionApi = async (
  query: ListEmployeesDto = {},
  signal?: AbortSignal
) => {
  const queryString = toQueryString(query)
  const response = await fetch(
    queryString ? `${COLLECTION_URL}?${queryString}` : COLLECTION_URL,
    { signal }
  )
  if (!response.ok) throw await readHttpError(response)
  return EmployeeCollectionSchema.parse(await response.json())
}

// Les grades (rôles) existants, du plus haut rang au plus bas : les choix du filtre « Grade ».
export const fetchEmployeeGradesApi = async (signal?: AbortSignal) => {
  const response = await fetch(`${COLLECTION_URL}/grades`, { signal })
  if (!response.ok) throw await readHttpError(response)
  return EmployeeGradesSchema.parse(await response.json())
}
