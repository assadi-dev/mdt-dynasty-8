"use client"

import { ReceiptIcon } from "lucide-react"

import { CustomFormModalContent } from "@/components/shared/Modals/custom-form-modal-content"
import { IconModalHeader } from "@/components/shared/Modals/icon-modal-header"
import { SheetGrabber } from "@/components/shared/Modals/mobile-sheet"
import { TAX } from "@/constants/tax"
import type { Tax } from "@/features/taxes/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { TaxForm } from "../form/tax-form"

// Contenu de la fenêtre d'ajout (sans `tax`) ou de modification d'une taxe, à passer à
// `useModalController().open()`. La taxe est celle de la ligne à l'ouverture : la fenêtre garde cet
// instantané. Elle démonte son contenu fermée : le formulaire repart de champs vides (ou de la taxe) à
// chaque ouverture, et se ferme à la réussite, jamais sur un échec : la saisie reste.
export function TaxFormModal({ tax }: { tax?: Tax }) {
  const { close } = useModalController()

  return (
    <>
      <SheetGrabber />
      <CustomFormModalContent
        header={
          <IconModalHeader
            icon={ReceiptIcon}
            title={tax ? TAX.form.editTitle : TAX.form.createTitle}
            description={
              tax ? TAX.form.editDescription : TAX.form.createDescription
            }
          />
        }
      >
        <TaxForm tax={tax} onSuccess={close} />
      </CustomFormModalContent>
    </>
  )
}
