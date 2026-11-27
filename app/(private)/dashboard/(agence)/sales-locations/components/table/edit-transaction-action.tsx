"use client"

import { PencilIcon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { TRANSACTION } from "@/constants/transaction"
import type { Transaction } from "@/features/transactions/dto/schema"

// Action de ligne « Modifier » : ouvre la fenêtre de modification (les trois étapes de l'ajout, préremplies).
export function EditTransactionAction({
  transaction,
  onRequest,
}: {
  transaction: Transaction
  onRequest: (transaction: Transaction) => void
}) {
  return (
    <DataTableAction
      icon={PencilIcon}
      label={TRANSACTION.rowAction.edit}
      onClick={() => onRequest(transaction)}
    />
  )
}
