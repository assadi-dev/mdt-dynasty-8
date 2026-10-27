"use client"

import { useCallback } from "react"

import { MOBILE_SHEET_CLASS } from "@/components/shared/Modals/mobile-sheet"
import { useModalController } from "@/hooks/use-modal-controller"
import { cn } from "@/lib/utils"

import { SaleLocationFormModal } from "../components/modal/sale-location-form-modal"

// Ouvre la fenêtre d'ajout en trois étapes (bouton « Ajouter » de la page). Un formulaire ne se ferme pas par
// un faux clic à côté : la saisie serait perdue. 640 px de large (maquette `DKaWZ`) ; sous `sm`, la fenêtre se pose
// en bas de l'écran, comme une feuille.
export function useCreateSaleLocationModal() {
  const { open } = useModalController()

  return useCallback(
    () =>
      open({
        components: <SaleLocationFormModal />,
        size: "lg",
        contentClassName: cn("sm:max-w-[640px]", MOBILE_SHEET_CLASS),
        disablePointerDismissal: true,
      }),
    [open]
  )
}
