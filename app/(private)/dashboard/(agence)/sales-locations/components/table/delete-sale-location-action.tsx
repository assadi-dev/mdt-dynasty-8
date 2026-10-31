"use client"

import { Trash2Icon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { SALE_LOCATION } from "@/constants/sale-location"
import type { SaleLocation } from "@/features/sale-locations/dto/schema"

// Action de ligne « Supprimer » : ouvre la fenêtre de confirmation (`useDeleteSaleLocationsModal`), la même
// que celle de l'action groupée. Toujours la dernière du menu.
export function DeleteSaleLocationAction({
  saleLocation,
  onRequest,
}: {
  saleLocation: SaleLocation
  onRequest: (saleLocation: SaleLocation) => void
}) {
  return (
    <DataTableAction
      icon={Trash2Icon}
      label={SALE_LOCATION.rowAction.delete}
      destructive
      onClick={() => onRequest(saleLocation)}
    />
  )
}
