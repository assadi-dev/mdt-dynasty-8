"use client"

import { PencilIcon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { MARGIN } from "@/constants/margin"
import type { TransactionType } from "@/features/transaction-types/dto/schema"

// Action de ligne « Modifier » : ouvre le formulaire de la marge.
export function EditMarginAction({
  margin,
  onRequest,
}: {
  margin: TransactionType
  onRequest: (margin: TransactionType) => void
}) {
  return (
    <DataTableAction
      icon={PencilIcon}
      label={MARGIN.rowAction.edit}
      onClick={() => onRequest(margin)}
    />
  )
}
