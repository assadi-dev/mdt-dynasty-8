"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchRoleCollectionApi } from "../services/roles.api"
import { ROLES } from "../services/roles.queries"

// Tous les rôles, du plus haut rang au plus bas. La liste n'est pas paginée : elle est courte et
// toute à l'écran (panneau de gauche).
export function useFetchRoleCollection() {
  return useQuery({
    queryKey: ROLES.collection,
    queryFn: ({ signal }) => fetchRoleCollectionApi(signal),
  })
}
