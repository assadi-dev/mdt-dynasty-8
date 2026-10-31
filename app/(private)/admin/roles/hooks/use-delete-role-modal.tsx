"use client"

import { useCallback } from "react"

import type { RoleListItem } from "@/features/roles/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { DeleteRoleModal } from "../components/modal/delete-role-modal"

// Ouvre la confirmation de suppression d'un rôle. `alertdialog` : une confirmation qui interrompt
// l'utilisateur, un clic à côté ne la ferme pas. `roles` donne les rôles d'accueil possibles.
export function useDeleteRoleModal() {
  const { open } = useModalController()

  return useCallback(
    (props: { role: RoleListItem; roles: RoleListItem[] }) =>
      open({
        components: <DeleteRoleModal {...props} />,
        size: "md",
        role: "alertdialog",
      }),
    [open]
  )
}
