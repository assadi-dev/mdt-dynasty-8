"use client"

import { Trash2Icon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { MARGIN } from "@/constants/margin"
import type { TransactionType } from "@/features/transaction-types/dto/schema"

// Action de ligne « Supprimer » : ouvre la fenêtre de confirmation (`useDeleteMarginsModal`), la même
// que celle de l'action groupée.
export function DeleteMarginAction({
  margin,
  onRequest,
}: {
  margin: TransactionType
  onRequest: (margin: TransactionType) => void
}) {
  return (
    <DataTableAction
      icon={Trash2Icon}
      label={MARGIN.rowAction.delete}
      destructive
      onClick={() => onRequest(margin)}
    />
  )
}
