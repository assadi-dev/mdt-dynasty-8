"use client"

import { useMemo } from "react"

import { MOBILE_SHEET_CLASS } from "@/components/shared/Modals/mobile-sheet"
import type { SaleLocation } from "@/features/sale-locations/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { cn } from "@/lib/utils"

import { EditSaleLocationModal } from "../components/modal/edit-sale-location-modal"
import { useDeleteSaleLocationsModal } from "./use-delete-sale-locations-modal"

// Les actions du menu « ⋮ » d'une transaction. `edit` ouvre la fenêtre de modification (statut, clés,
// facture) ; `remove` ouvre la confirmation de suppression, la même fenêtre que l'action groupée de la
// sélection.
export function useSaleLocationRowActions() {
  const { open } = useModalController()
  const requestDelete = useDeleteSaleLocationsModal()

  return useMemo(
    () => ({
      // Un formulaire ne se ferme pas par un faux clic à côté : la saisie serait perdue.
      edit: (saleLocation: SaleLocation) =>
        open({
          components: <EditSaleLocationModal saleLocation={saleLocation} />,
          size: "lg",
          contentClassName: cn("sm:max-w-[560px]", MOBILE_SHEET_CLASS),
          disablePointerDismissal: true,
        }),
      remove: (saleLocation: SaleLocation, onDeleted?: () => void) =>
        requestDelete([saleLocation], onDeleted),
    }),
    [open, requestDelete]
  )
}

export type SaleLocationRowActions = ReturnType<
  typeof useSaleLocationRowActions
>
