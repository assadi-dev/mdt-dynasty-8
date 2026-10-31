"use client"

import { KeyRoundIcon } from "lucide-react"

import { CustomFormModalContent } from "@/components/shared/Modals/custom-form-modal-content"
import { IconModalHeader } from "@/components/shared/Modals/icon-modal-header"
import { SheetGrabber } from "@/components/shared/Modals/mobile-sheet"
import { SALE_LOCATION } from "@/constants/sale-location"
import type { SaleLocation } from "@/features/sale-locations/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { SaleLocationEditForm } from "../form/sale-location-edit-form"

// Contenu de la fenêtre de modification d'une location ou vente, à passer à `useModalController().open()`. La
// transaction est celle de la ligne à l'ouverture : la fenêtre garde cet instantané. Elle se ferme à la
// réussite, jamais sur un échec : la saisie reste.
export function EditSaleLocationModal({
  saleLocation,
}: {
  saleLocation: SaleLocation
}) {
  const { close } = useModalController()

  return (
    <>
      <SheetGrabber />
      <CustomFormModalContent
        header={
          <IconModalHeader
            icon={KeyRoundIcon}
            title={SALE_LOCATION.form.editTitle}
            description={SALE_LOCATION.form.editDescription}
          />
        }
      >
        <SaleLocationEditForm saleLocation={saleLocation} onSuccess={close} />
      </CustomFormModalContent>
    </>
  )
}
