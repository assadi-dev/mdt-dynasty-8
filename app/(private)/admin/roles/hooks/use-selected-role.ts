"use client"

import { parseAsString, useQueryState } from "nuqs"
import { useCallback } from "react"

import type { RoleListItem } from "@/features/roles/dto/schema"

// Le rôle affiché dans l'éditeur est dans l'URL (`?role=<id>`) : un lien, un rechargement ou le
// bouton retour le rouvrent. Sans `?role=` (ou avec un rôle qui n'existe plus), c'est le premier de
// la liste, le plus haut.
export function useSelectedRole(roles: RoleListItem[] | undefined) {
  const [id, setId] = useQueryState("role", parseAsString)
  const selected = roles?.find((role) => role.id === id) ?? roles?.[0]

  const select = useCallback((roleId: string) => void setId(roleId), [setId])

  return { selected, select }
}
