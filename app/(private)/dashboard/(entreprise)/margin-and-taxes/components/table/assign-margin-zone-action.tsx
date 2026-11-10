"use client"

import { MapPinIcon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { MARGIN } from "@/constants/margin"
import type { TransactionType } from "@/features/transaction-types/dto/schema"

// Action de ligne « Affecter à un secteur » : ouvre la fenêtre de choix du secteur de la marge
// (`useAssignMarginZoneModal`), la même que celle de l'action groupée.
export function AssignMarginZoneAction({
  margin,
  onRequest,
}: {
  margin: TransactionType
  onRequest: (margin: TransactionType) => void
}) {
  return (
    <DataTableAction
      icon={MapPinIcon}
      label={MARGIN.rowAction.assignZone}
      onClick={() => onRequest(margin)}
    />
  )
}
