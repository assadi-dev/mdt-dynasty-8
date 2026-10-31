"use client"

import { PencilIcon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { SALE_LOCATION } from "@/constants/sale-location"
import type { SaleLocation } from "@/features/sale-locations/dto/schema"

// Action de ligne « Modifier » : ouvre la fenêtre de modification (statut, clés, facture).
export function EditSaleLocationAction({
  saleLocation,
  onRequest,
}: {
  saleLocation: SaleLocation
  onRequest: (saleLocation: SaleLocation) => void
}) {
  return (
    <DataTableAction
      icon={PencilIcon}
      label={SALE_LOCATION.rowAction.edit}
      onClick={() => onRequest(saleLocation)}
    />
  )
}
