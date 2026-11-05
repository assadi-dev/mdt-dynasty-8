"use client"

import type { PropertyCategory } from "@/features/property-categories/dto/schema"

import { useDeletePropertyCategoriesModal } from "./use-delete-property-categories-modal"

// Les actions groupées de la barre de sélection. `remove` ouvre la confirmation de suppression (la même
// fenêtre que l'action de ligne) ; la sélection se vide (`onDeleted`) une fois les catégories supprimées.
export function usePropertyCategoriesSelectionActions({
  onDeleted,
}: {
  onDeleted: () => void
}) {
  const requestDelete = useDeletePropertyCategoriesModal()

  return {
    remove: (categories: PropertyCategory[]) =>
      requestDelete(categories, onDeleted),
  }
}
