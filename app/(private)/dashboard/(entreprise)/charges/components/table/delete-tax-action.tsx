"use client"

import { Trash2Icon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { TAX } from "@/constants/tax"
import type { Tax } from "@/features/taxes/dto/schema"

// Action de ligne « Supprimer » : ouvre la fenêtre de confirmation (`useDeleteTaxesModal`), la même
// que celle de l'action groupée.
export function DeleteTaxAction({
  tax,
  onRequest,
}: {
  tax: Tax
  onRequest: (tax: Tax) => void
}) {
  return (
    <DataTableAction
      icon={Trash2Icon}
      label={TAX.rowAction.delete}
      destructive
      onClick={() => onRequest(tax)}
    />
  )
}
