"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchRoleMembersApi } from "../services/roles.api"
import { ROLES } from "../services/roles.queries"

// Les membres d'un rôle. `enabled` : l'onglet « Membres » ne les demande qu'une fois ouvert (et la
// fenêtre de suppression, quand le rôle en a).
export function useFetchRoleMembers(id: string, enabled = true) {
  return useQuery({
    queryKey: ROLES.members(id),
    queryFn: ({ signal }) => fetchRoleMembersApi(id, signal),
    enabled,
  })
}
