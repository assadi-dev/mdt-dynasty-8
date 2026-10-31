"use client"

import { Trash2Icon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { SALE_LOCATION } from "@/constants/sale-location"
import type { SaleLocation } from "@/features/sale-locations/dto/schema"

// Action groupée « Supprimer » de la barre flottante. Elle ne supprime pas elle-même : elle demande la
// fenêtre de confirmation (`useDeleteSaleLocationsModal`), donc `preventDefault` garde la barre et la
// sélection ; la sélection se vide une fois les transactions supprimées.
export function RemoveSaleLocationsAction({
  saleLocations,
  onRequest,
}: {
  saleLocations: SaleLocation[]
  onRequest: (saleLocations: SaleLocation[]) => void
}) {
  return (
    <ActionBarItem
      variant="destructive"
      onSelect={(event) => {
        event.preventDefault()
        onRequest(saleLocations)
      }}
    >
      <Trash2Icon />
      {SALE_LOCATION.button.deleteMany}
    </ActionBarItem>
  )
}
