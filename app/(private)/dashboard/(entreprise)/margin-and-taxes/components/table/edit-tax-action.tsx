"use client"

import { PencilIcon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { TAX } from "@/constants/tax"
import type { Tax } from "@/features/taxes/dto/schema"

// Action de ligne « Modifier » : ouvre le formulaire de la taxe.
export function EditTaxAction({
  tax,
  onRequest,
}: {
  tax: Tax
  onRequest: (tax: Tax) => void
}) {
  return (
    <DataTableAction
      icon={PencilIcon}
      label={TAX.rowAction.edit}
      onClick={() => onRequest(tax)}
    />
  )
}
