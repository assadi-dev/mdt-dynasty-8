"use client"

import type { TransactionType } from "@/features/transaction-types/dto/schema"

import { useDeleteMarginsModal } from "./use-delete-margins-modal"

// Les actions groupées de la barre de sélection. `remove` ouvre la confirmation de suppression (la
// même fenêtre que l'action de ligne) ; la sélection se vide (`onDeleted`) une fois les marges
// supprimées.
export function useMarginsSelectionActions({
  onDeleted,
}: {
  onDeleted: () => void
}) {
  const requestDelete = useDeleteMarginsModal()

  return {
    remove: (margins: TransactionType[]) => requestDelete(margins, onDeleted),
  }
}
