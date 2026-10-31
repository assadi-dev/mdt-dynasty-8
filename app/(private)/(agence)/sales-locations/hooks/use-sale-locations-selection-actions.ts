"use client"

import type { SaleLocation } from "@/features/sale-locations/dto/schema"

import { useDeleteSaleLocationsModal } from "./use-delete-sale-locations-modal"

// Les actions groupées de la barre de sélection : pour l'instant « Supprimer », qui ouvre la confirmation (la
// même fenêtre que l'action de ligne). La sélection se vide (`onDeleted`) une fois les transactions
// supprimées ; sur un échec, même partiel, elle reste pour un nouvel essai.
export function useSaleLocationsSelectionActions({
  onDeleted,
}: {
  onDeleted: () => void
}) {
  const requestDelete = useDeleteSaleLocationsModal()

  return {
    remove: (saleLocations: SaleLocation[]) =>
      requestDelete(saleLocations, onDeleted),
  }
}
