"use client"

import { useMemo } from "react"

import type { Transaction } from "@/features/transactions/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { TransactionFormModal } from "../components/modal/transaction-form-modal"
import { TRANSACTION_MODAL_OPTIONS } from "./use-create-transaction-modal"
import { useDeleteTransactionsModal } from "./use-delete-transactions-modal"
import { useSetTransactionsStatusModal } from "./use-set-transactions-status-modal"

// Les actions d'une ligne. Menu « ⋮ » : `edit` ouvre la fenêtre de modification (les trois étapes de l'ajout,
// préremplies) et `remove` la confirmation de suppression. Pastille de statut : `setStatus` ouvre la fenêtre de choix du statut.
// Les fenêtres de suppression et de statut sont celles des actions groupées de la sélection.
export function useTransactionRowActions() {
  const { open } = useModalController()
  const requestDelete = useDeleteTransactionsModal()
  const requestStatus = useSetTransactionsStatusModal()

  return useMemo(
    () => ({
      edit: (transaction: Transaction) =>
        open({
          components: <TransactionFormModal transaction={transaction} />,
          ...TRANSACTION_MODAL_OPTIONS,
        }),
      setStatus: (transaction: Transaction) => requestStatus([transaction]),
      remove: (transaction: Transaction, onDeleted?: () => void) =>
        requestDelete([transaction], onDeleted),
    }),
    [open, requestDelete, requestStatus]
  )
}

export type TransactionRowActions = ReturnType<typeof useTransactionRowActions>
