"use client"

import { useCallback } from "react"

import type { Property } from "@/features/properties/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { DeletePropertiesModal } from "../components/modal/delete-properties-modal"

// Ouvre la confirmation de suppression : **une seule fenêtre**, partagée par l'action de ligne
// (« Supprimer », un bien) et l'action groupée de la barre de sélection (plusieurs). `onDeleted` s'exécute
// une fois la suppression faite (la sélection se vide). `alertdialog` : une confirmation qui interrompt
// l'utilisateur, un clic à côté ne la ferme pas.
export function useDeletePropertiesModal() {
  const { open } = useModalController()

  return useCallback(
    (properties: Property[], onDeleted?: () => void) =>
      open({
        components: (
          <DeletePropertiesModal
            properties={properties}
            onDeleted={onDeleted}
          />
        ),
        size: "md",
        role: "alertdialog",
      }),
    [open]
  )
}
