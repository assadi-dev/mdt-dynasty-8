"use client"

import { useMemo } from "react"

import { MOBILE_SHEET_CLASS } from "@/components/shared/Modals/mobile-sheet"
import type { Transaction } from "@/features/transactions/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { cn } from "@/lib/utils"

import { EditTransactionModal } from "../components/modal/edit-transaction-modal"
import { useDeleteTransactionsModal } from "./use-delete-transactions-modal"
import { useSetTransactionsStatusModal } from "./use-set-transactions-status-modal"

// Les actions d'une ligne. Menu « ⋮ » : `edit` ouvre la fenêtre de modification (statut, clés, facture) et
// `remove` la confirmation de suppression. Pastille de statut : `setStatus` ouvre la fenêtre de choix du statut.
// Les fenêtres de suppression et de statut sont celles des actions groupées de la sélection.
export function useTransactionRowActions() {
  const { open } = useModalController()
  const requestDelete = useDeleteTransactionsModal()
  const requestStatus = useSetTransactionsStatusModal()

  return useMemo(
    () => ({
      // Un formulaire ne se ferme pas par un faux clic à côté : la saisie serait perdue.
      edit: (transaction: Transaction) =>
        open({
          components: <EditTransactionModal transaction={transaction} />,
          size: "lg",
          contentClassName: cn("sm:max-w-[560px]", MOBILE_SHEET_CLASS),
          disablePointerDismissal: true,
        }),
      setStatus: (transaction: Transaction) => requestStatus([transaction]),
      remove: (transaction: Transaction, onDeleted?: () => void) =>
        requestDelete([transaction], onDeleted),
    }),
    [open, requestDelete, requestStatus]
  )
}

export type TransactionRowActions = ReturnType<typeof useTransactionRowActions>
