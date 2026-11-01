"use client"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { TRANSACTION } from "@/constants/transaction"
import type { Transaction } from "@/features/transactions/dto/schema"
import { toFullName } from "@/lib/full-name"

import { useTransactionMutation } from "../../hooks/use-transaction-mutation"
import { toDeleteTitle } from "../../services/transactions.utils"

// Au-delà, la liste des transactions se résume en « + N autres ».
const LISTED_NAMES = 5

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
  const listed = transactions.slice(0, LISTED_NAMES)
  const hidden = transactions.length - listed.length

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
      <ul className="flex flex-col gap-1 rounded-md border border-lux-cream/12 bg-lux-surface-1 px-3.5 py-3 text-sm text-lux-text-soft">
        {listed.map((transaction) => (
          <li key={transaction.id}>
            {transaction.property.name} — {toFullName(transaction.client)}
          </li>
        ))}
        {hidden > 0 ? (
          <li className="text-lux-text-dim">
            + {hidden} {TRANSACTION.dialog.others}
          </li>
        ) : null}
      </ul>
    </ConfirmModalContent>
  )
}
