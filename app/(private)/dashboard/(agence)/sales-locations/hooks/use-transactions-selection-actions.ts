"use client"

import type { Transaction } from "@/features/transactions/dto/schema"

import { useDeleteTransactionsModal } from "./use-delete-transactions-modal"

// Les actions groupées de la barre de sélection : pour l'instant « Supprimer », qui ouvre la confirmation (la
// même fenêtre que l'action de ligne). La sélection se vide (`onDeleted`) une fois les transactions
// supprimées ; sur un échec, même partiel, elle reste pour un nouvel essai.
export function useTransactionsSelectionActions({
  onDeleted,
}: {
  onDeleted: () => void
}) {
  const requestDelete = useDeleteTransactionsModal()

  return {
    remove: (transactions: Transaction[]) =>
      requestDelete(transactions, onDeleted),
  }
}
