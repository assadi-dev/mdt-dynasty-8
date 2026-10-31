"use client"

import { useCallback } from "react"

import type { SaleLocation } from "@/features/sale-locations/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { DeleteSaleLocationsModal } from "../components/modal/delete-sale-locations-modal"

// Ouvre la confirmation de suppression : **une seule fenêtre**, partagée par l'action de ligne
// (« Supprimer », une transaction) et l'action groupée de la barre de sélection (plusieurs). `onDeleted`
// s'exécute une fois la suppression faite (la sélection se vide). `alertdialog` : une confirmation qui
// interrompt l'utilisateur, un clic à côté ne la ferme pas.
export function useDeleteSaleLocationsModal() {
  const { open } = useModalController()

  return useCallback(
    (saleLocations: SaleLocation[], onDeleted?: () => void) =>
      open({
        components: (
          <DeleteSaleLocationsModal
            saleLocations={saleLocations}
            onDeleted={onDeleted}
          />
        ),
        size: "md",
        role: "alertdialog",
      }),
    [open]
  )
}
