"use client"

import { KeyRoundIcon } from "lucide-react"

import { CustomFormModalContent } from "@/components/shared/Modals/custom-form-modal-content"
import { IconModalHeader } from "@/components/shared/Modals/icon-modal-header"
import { SheetGrabber } from "@/components/shared/Modals/mobile-sheet"
import { SALE_LOCATION } from "@/constants/sale-location"
import { useModalController } from "@/hooks/use-modal-controller"

import { useSaleLocationForm } from "../../hooks/use-sale-location-form"
import {
  SALE_LOCATION_STEP_COUNT,
  SALE_LOCATION_STEPS,
} from "../../types/sale-location-step"
import { SaleLocationForm } from "../form/sale-location-form"

// Contenu de la fenêtre d'ajout d'une location ou vente (maquette `DKaWZ`), à passer à
// `useModalController().open()`. Médaillon or (clé), titre « Nouvelle location / vente » et, dessous, l'étape en
// cours : « Étape 1 sur 3 — Client, bien et taxes ». Elle démonte son contenu fermée : le formulaire repart à
// vide à chaque ouverture, et se ferme à la réussite, jamais sur un échec : la saisie reste.
export function SaleLocationFormModal() {
  const { close } = useModalController()
  const state = useSaleLocationForm({ onSuccess: close })
  const { current } = state.steps

  return (
    <>
      <SheetGrabber />
      <CustomFormModalContent
        header={
          <IconModalHeader
            icon={KeyRoundIcon}
            title={SALE_LOCATION.form.createTitle}
            description={SALE_LOCATION.form.stepOf(
              current + 1,
              SALE_LOCATION_STEP_COUNT,
              SALE_LOCATION.form.steps[SALE_LOCATION_STEPS[current].id]
            )}
          />
        }
      >
        <SaleLocationForm state={state} />
      </CustomFormModalContent>
    </>
  )
}
