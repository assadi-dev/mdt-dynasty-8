"use client"

import { useCallback, useState } from "react"

import type { RoleListItem } from "@/features/roles/dto/schema"
import {
  collapsePermissions,
  isWildcard,
  type Permission,
} from "@/features/roles/entities/permissions"

import {
  normalizeDraft,
  setPermissions,
  setResource,
  toChanges,
  togglePermission,
} from "../services/roles.utils"
import type { RoleDraft } from "../types/role"
import type { Resource } from "@/features/roles/entities/permissions"
import { useRoleMutation } from "./use-role-mutation"

// L'état de l'éditeur : ce que l'utilisateur change sur le rôle affiché (son nom, ses actions) avant
// de l'enregistrer. Un brouillon par rôle, gardé quand on passe à un autre rôle puis qu'on revient : rien
// n'est perdu en parcourant la liste. Il s'efface à l'enregistrement, à « Annuler les modifications »,
// ou dès qu'il redevient identique au rôle enregistré.
//
// `grantable` : les actions que l'utilisateur peut cocher ou décocher (cf. `RoleAbilities`) ; les autres
// ne changent jamais, même par « Tout cocher ».
export function useRoleEditor(
  role: RoleListItem | undefined,
  grantable: readonly Permission[]
) {
  const { update } = useRoleMutation()
  const [drafts, setDrafts] = useState<Record<string, RoleDraft>>({})

  const draft = role ? normalizeDraft(role, drafts[role.id]) : undefined
  const changes = role ? toChanges(role, drafts[role.id]) : []
  // Ce que l'éditeur montre : le brouillon par-dessus le rôle enregistré.
  const name = draft?.name ?? role?.name ?? ""
  const permissions = draft?.permissions ?? role?.permissions ?? []

  const patch = useCallback(
    (next: RoleDraft) => {
      if (!role) return
      setDrafts((all) => ({ ...all, [role.id]: { ...all[role.id], ...next } }))
    },
    [role]
  )

  const discard = useCallback(() => {
    if (!role) return
    setDrafts(({ [role.id]: _removed, ...rest }) => rest)
  }, [role])

  return {
    name,
    permissions,
    changes,
    isDirty: changes.length > 0,
    isSaving: update.isPending,
    setName: (value: string) => patch({ name: value }),
    toggle: (permission: Permission) =>
      patch({
        permissions: togglePermission(permissions, permission, grantable),
      }),
    setMany: (targets: readonly Permission[], checked: boolean) =>
      patch({
        permissions: setPermissions(permissions, targets, checked, grantable),
      }),
    setPage: (resource: Resource, checked: boolean) =>
      patch({
        permissions: setResource(permissions, resource, checked, grantable),
      }),
    // « Tout accorder » coche chaque action, pas les contrôles totaux : le rôle n'hérite pas des
    // actions que les prochaines versions ajouteront sans qu'on l'ait décidé.
    setAll: (checked: boolean) =>
      patch({
        permissions: setPermissions(
          permissions,
          checked
            ? grantable.filter((permission) => !isWildcard(permission))
            : permissions,
          checked,
          grantable
        ),
      }),
    discard,
    save: () => {
      if (!role || !draft) return
      // Un contrôle total part seul (`client:*`), sans les actions qu'il emporte : c'est ce que le
      // serveur range en base.
      update.mutate(
        {
          id: role.id,
          ...draft,
          ...(draft.permissions && {
            permissions: collapsePermissions(draft.permissions),
          }),
        },
        { onSuccess: discard }
      )
    },
  }
}
