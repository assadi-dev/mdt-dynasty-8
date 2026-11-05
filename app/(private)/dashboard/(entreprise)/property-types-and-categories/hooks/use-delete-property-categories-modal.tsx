"use client"

import { useCallback } from "react"

import type { PropertyCategory } from "@/features/property-categories/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { DeletePropertyCategoriesModal } from "../components/modal/delete-property-categories-modal"

// Ouvre la confirmation de suppression : **une seule fenêtre**, partagée par l'action de ligne
// (« Supprimer », une catégorie) et l'action groupée de la barre de sélection (plusieurs). `onDeleted`
// s'exécute une fois la suppression faite (la sélection se vide). `alertdialog` : une confirmation qui
// interrompt l'utilisateur, un clic à côté ne la ferme pas.
export function useDeletePropertyCategoriesModal() {
  const { open } = useModalController()

  return useCallback(
    (categories: PropertyCategory[], onDeleted?: () => void) =>
      open({
        components: (
          <DeletePropertyCategoriesModal
            categories={categories}
            onDeleted={onDeleted}
          />
        ),
        size: "md",
        role: "alertdialog",
      }),
    [open]
  )
}
