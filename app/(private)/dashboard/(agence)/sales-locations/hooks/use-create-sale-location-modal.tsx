"use client"

import { useCallback } from "react"

import { MOBILE_SHEET_CLASS } from "@/components/shared/Modals/mobile-sheet"
import { useModalController } from "@/hooks/use-modal-controller"
import { cn } from "@/lib/utils"

import { SaleLocationFormModal } from "../components/modal/sale-location-form-modal"

// Ouvre la fenêtre d'ajout en trois étapes (bouton « Ajouter » de la page). Un formulaire ne se ferme pas par
// un faux clic à côté : la saisie serait perdue. 640 px de large (maquette `DKaWZ`) ; sous `sm`, la fenêtre se pose
// en bas de l'écran, comme une feuille.
//
// Sa **hauteur est plafonnée** à celle de l'écran (marge de 1 rem), sur ordinateur comme sur mobile (feuille à
// 92 %) : la fenêtre est une colonne dont l'en-tête, la barre d'étapes et le pied restent en place, et dont
// seul le corps du formulaire défile (`SaleLocationForm`). Sans plafond, beaucoup de taxes la feraient dépasser
// l'écran, « Enregistrer » hors d'atteinte. `max-sm:overflow-hidden` remplace le défilement de toute la feuille
// de `MOBILE_SHEET_CLASS`.
export function useCreateSaleLocationModal() {
  const { open } = useModalController()

  return useCallback(
    () =>
      open({
        components: <SaleLocationFormModal />,
        size: "lg",
        contentClassName: cn(
          "flex flex-col overflow-hidden sm:max-h-[calc(100dvh-2rem)] sm:max-w-[640px]",
          MOBILE_SHEET_CLASS,
          "max-sm:overflow-hidden"
        ),
        disablePointerDismissal: true,
      }),
    [open]
  )
}
