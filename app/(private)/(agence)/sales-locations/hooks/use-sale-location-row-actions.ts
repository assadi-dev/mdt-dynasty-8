"use client"

import { useMemo } from "react"

import type { SaleLocation } from "@/features/sale-locations/dto/schema"

import { useDeleteSaleLocationsModal } from "./use-delete-sale-locations-modal"

// Les actions du menu « ⋮ » d'une transaction. `remove` ouvre la confirmation de suppression, la même
// fenêtre que l'action groupée de la sélection. « Modifier » viendra avec sa fenêtre.
export function useSaleLocationRowActions() {
  const requestDelete = useDeleteSaleLocationsModal()

  return useMemo(
    () => ({
      remove: (saleLocation: SaleLocation, onDeleted?: () => void) =>
        requestDelete([saleLocation], onDeleted),
    }),
    [requestDelete]
  )
}

export type SaleLocationRowActions = ReturnType<
  typeof useSaleLocationRowActions
>
