"use client"

import type { Property } from "@/features/properties/dto/schema"

import { useDeletePropertiesModal } from "./use-delete-properties-modal"

// Les actions groupées de la barre de sélection. `remove` ouvre la confirmation de suppression (la même
// fenêtre que l'action de ligne) ; la sélection se vide (`onDeleted`) une fois les biens supprimés.
export function usePropertiesSelectionActions({
  onDeleted,
}: {
  onDeleted: () => void
}) {
  const requestDelete = useDeletePropertiesModal()

  return {
    remove: (properties: Property[]) => requestDelete(properties, onDeleted),
  }
}
