"use client"

import type { PropertyCategory } from "@/features/property-categories/dto/schema"

import { useDeletePropertyCategoriesModal } from "./use-delete-property-categories-modal"
import { useSetPropertyCategoriesVisibilityModal } from "./use-set-property-categories-visibility-modal"

// Les actions groupées de la barre de sélection. `setVisibility` ouvre la fenêtre « Visible » (interrupteur
// Oui / Non), `remove` la confirmation de suppression (la même fenêtre que l'action de ligne) ; la sélection
// se vide (`onDone`) une fois l'action faite.
export function usePropertyCategoriesSelectionActions({
  onDone,
}: {
  onDone: () => void
}) {
  const requestDelete = useDeletePropertyCategoriesModal()
  const requestVisibility = useSetPropertyCategoriesVisibilityModal()

  return {
    setVisibility: (categories: PropertyCategory[]) =>
      requestVisibility(categories, onDone),
    remove: (categories: PropertyCategory[]) =>
      requestDelete(categories, onDone),
  }
}
