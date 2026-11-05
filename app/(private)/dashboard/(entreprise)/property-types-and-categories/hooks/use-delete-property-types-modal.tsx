"use client"

import { useCallback } from "react"

import type { PropertyType } from "@/features/property-types/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { DeletePropertyTypesModal } from "../components/modal/delete-property-types-modal"

// Ouvre la confirmation de suppression : **une seule fenêtre**, partagée par l'action de ligne
// (« Supprimer », un type) et l'action groupée de la barre de sélection (plusieurs). `onDeleted`
// s'exécute une fois la suppression faite (la sélection se vide). `alertdialog` : une confirmation qui
// interrompt l'utilisateur, un clic à côté ne la ferme pas.
export function useDeletePropertyTypesModal() {
  const { open } = useModalController()

  return useCallback(
    (types: PropertyType[], onDeleted?: () => void) =>
      open({
        components: (
          <DeletePropertyTypesModal types={types} onDeleted={onDeleted} />
        ),
        size: "md",
        role: "alertdialog",
      }),
    [open]
  )
}
