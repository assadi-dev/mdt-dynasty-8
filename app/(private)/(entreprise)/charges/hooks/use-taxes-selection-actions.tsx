"use client"

import type { Tax } from "@/features/taxes/dto/schema"

import { useDeleteTaxesModal } from "./use-delete-taxes-modal"

// Les actions groupées de la barre de sélection. `remove` ouvre la confirmation de suppression (la
// même fenêtre que l'action de ligne) ; la sélection se vide (`onDeleted`) une fois les taxes
// supprimées.
export function useTaxesSelectionActions({
  onDeleted,
}: {
  onDeleted: () => void
}) {
  const requestDelete = useDeleteTaxesModal()

  return {
    remove: (taxes: Tax[]) => requestDelete(taxes, onDeleted),
  }
}
