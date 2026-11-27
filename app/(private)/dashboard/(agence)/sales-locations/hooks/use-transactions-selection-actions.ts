"use client"

import type { Transaction } from "@/features/transactions/dto/schema"

import { useDeleteTransactionsModal } from "./use-delete-transactions-modal"
import { useSetTransactionsStatusModal } from "./use-set-transactions-status-modal"

// Les actions groupées de la barre de sélection. `setStatus` ouvre la fenêtre de choix du statut et `remove` la
// confirmation de suppression (les mêmes fenêtres que les actions de ligne). La sélection se vide (`onDone`) une
// fois les statuts changés ou les transactions supprimées.
export function useTransactionsSelectionActions({
  onDone,
}: {
  onDone: () => void
}) {
  const requestStatus = useSetTransactionsStatusModal()
  const requestDelete = useDeleteTransactionsModal()

  return {
    setStatus: (transactions: Transaction[]) =>
      requestStatus(transactions, onDone),
    remove: (transactions: Transaction[]) =>
      requestDelete(transactions, onDone),
  }
}
