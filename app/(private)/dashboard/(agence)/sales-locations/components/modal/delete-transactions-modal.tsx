"use client"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { TRANSACTION } from "@/constants/transaction"
import type { Transaction } from "@/features/transactions/dto/schema"

import { useTransactionMutation } from "../../hooks/use-transaction-mutation"
import { toDeleteTitle } from "../../services/transactions.utils"
import { TransactionNamesList } from "./transaction-names-list"

// Contenu de la confirmation de suppression, à ouvrir avec `role: "alertdialog"`. Pour une transaction (action
// de ligne) comme pour plusieurs (sélection) : elle reçoit une liste. Une seule passe par `remove`, plusieurs
// par `removeMany` (deux routes). `onDeleted` vide la sélection de la page. Le toast part de la mutation ;
// `mutateAsync` lève en cas d'échec, la fenêtre reste alors ouverte.
export function DeleteTransactionsModal({
  transactions,
  onDeleted,
}: {
  transactions: Transaction[]
  onDeleted?: () => void
}) {
  const { remove, removeMany } = useTransactionMutation()

  async function confirm() {
    if (transactions.length === 1) {
      await remove.mutateAsync(transactions[0].id)
    } else {
      await removeMany.mutateAsync(
        transactions.map((transaction) => transaction.id)
      )
    }
    onDeleted?.()
  }

  return (
    <ConfirmModalContent
      tone="destructive"
      title={toDeleteTitle(transactions.length, TRANSACTION.dialog)}
      description={
        transactions.length > 1
          ? TRANSACTION.dialog.deleteManyDescription
          : TRANSACTION.dialog.deleteDescription
      }
      confirmLabel={TRANSACTION.button.delete}
      pendingLabel={TRANSACTION.button.deleting}
      onConfirm={confirm}
    >
      <TransactionNamesList transactions={transactions} />
    </ConfirmModalContent>
  )
}
