"use client"

import { useMemo } from "react"

import { MOBILE_SHEET_CLASS } from "@/components/shared/Modals/mobile-sheet"
import type { Transaction } from "@/features/transactions/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { cn } from "@/lib/utils"

import { EditTransactionModal } from "../components/modal/edit-transaction-modal"
import { useDeleteTransactionsModal } from "./use-delete-transactions-modal"

// Les actions du menu « ⋮ » d'une transaction. `edit` ouvre la fenêtre de modification (statut, clés,
// facture) ; `remove` ouvre la confirmation de suppression, la même fenêtre que l'action groupée de la
// sélection.
export function useTransactionRowActions() {
  const { open } = useModalController()
  const requestDelete = useDeleteTransactionsModal()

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
      remove: (transaction: Transaction, onDeleted?: () => void) =>
        requestDelete([transaction], onDeleted),
    }),
    [open, requestDelete]
  )
}

export type TransactionRowActions = ReturnType<typeof useTransactionRowActions>
