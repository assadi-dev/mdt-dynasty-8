"use client"

import { Trash2Icon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { TRANSACTION } from "@/constants/transaction"
import type { Transaction } from "@/features/transactions/dto/schema"

// Action de ligne « Supprimer » : ouvre la fenêtre de confirmation (`useDeleteTransactionsModal`), la même
// que celle de l'action groupée. Toujours la dernière du menu.
export function DeleteTransactionAction({
  transaction,
  onRequest,
}: {
  transaction: Transaction
  onRequest: (transaction: Transaction) => void
}) {
  return (
    <DataTableAction
      icon={Trash2Icon}
      label={TRANSACTION.rowAction.delete}
      destructive
      onClick={() => onRequest(transaction)}
    />
  )
}
