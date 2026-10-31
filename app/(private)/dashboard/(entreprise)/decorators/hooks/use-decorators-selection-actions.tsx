"use client"

import type { Decorator } from "@/features/decorators/dto/schema"

import { useDeleteDecoratorsModal } from "./use-delete-decorators-modal"

// Les actions groupées de la barre de sélection. `remove` ouvre la confirmation de suppression (la même
// fenêtre que l'action de ligne) ; la sélection se vide (`onDeleted`) une fois les décorateurs supprimés.
export function useDecoratorsSelectionActions({
  onDeleted,
}: {
  onDeleted: () => void
}) {
  const requestDelete = useDeleteDecoratorsModal()

  return {
    remove: (decorators: Decorator[]) => requestDelete(decorators, onDeleted),
  }
}
