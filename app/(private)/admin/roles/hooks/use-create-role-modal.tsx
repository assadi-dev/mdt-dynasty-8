"use client"

import { useCallback } from "react"

import type { RoleListItem } from "@/features/roles/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { RoleFormModal } from "../components/modal/role-form-modal"

// Ouvre la fenêtre de création d'un rôle : **une seule fenêtre**, partagée par le bouton « Créer un
// rôle » du panneau et « Dupliquer » de l'éditeur (`copyFrom`). `onCreated` reçoit le rôle créé : la
// page l'affiche aussitôt (« Créer et configurer »). Un formulaire ne se ferme pas par un faux clic à
// côté : la saisie serait perdue.
export function useCreateRoleModal() {
  const { open } = useModalController()

  return useCallback(
    (props: {
      roles: RoleListItem[]
      actorLevel: number
      copyFrom?: RoleListItem
      onCreated: (role: RoleListItem) => void
    }) =>
      open({
        components: <RoleFormModal {...props} />,
        size: "lg",
        contentClassName: "sm:max-w-[520px]",
        disablePointerDismissal: true,
      }),
    [open]
  )
}
