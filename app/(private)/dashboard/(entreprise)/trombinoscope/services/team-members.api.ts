import { readHttpError } from "@/core/http/http-errors"
import {
  TeamCollectionSchema,
  type ListTeamDto,
} from "@/features/employees/dto/schema"
import { toQueryString } from "@/lib/query-string"

// Le trombinoscope se lit sous la collection des employés : `employees/team` (une session suffit,
// aucune donnée RH n'en sort).
const COLLECTION_URL = "/api/v1/employees/team"

// Sans `query`, l'API applique ses valeurs par défaut : première page, 25 membres, le plus haut rang
// d'abord. `signal` annule la requête quand TanStack Query n'en a plus besoin.
export const fetchTeamMemberCollectionApi = async (
  query: ListTeamDto = {},
  signal?: AbortSignal
) => {
  const queryString = toQueryString(query)
  const response = await fetch(
    queryString ? `${COLLECTION_URL}?${queryString}` : COLLECTION_URL,
    { signal }
  )
  if (!response.ok) throw await readHttpError(response)
  return TeamCollectionSchema.parse(await response.json())
}
