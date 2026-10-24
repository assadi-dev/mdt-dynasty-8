"use client"

import { PercentIcon } from "lucide-react"

import { CustomFormModalContent } from "@/components/shared/Modals/custom-form-modal-content"
import { IconModalHeader } from "@/components/shared/Modals/icon-modal-header"
import { SheetGrabber } from "@/components/shared/Modals/mobile-sheet"
import { MARGIN } from "@/constants/margin"
import type { TransactionType } from "@/features/transaction-types/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { MarginForm } from "../form/margin-form"

// Contenu de la fenêtre d'ajout (sans `margin`) ou de modification d'une marge, à passer à
// `useModalController().open()`. La marge est celle de la ligne à l'ouverture : la fenêtre garde cet
// instantané. Elle démonte son contenu fermée : le formulaire repart de champs vides (ou de la marge)
// à chaque ouverture, et se ferme à la réussite, jamais sur un échec : la saisie reste.
export function MarginFormModal({ margin }: { margin?: TransactionType }) {
  const { close } = useModalController()

  return (
    <>
      <SheetGrabber />
      <CustomFormModalContent
        header={
          <IconModalHeader
            icon={PercentIcon}
            title={margin ? MARGIN.form.editTitle : MARGIN.form.createTitle}
            description={
              margin
                ? MARGIN.form.editDescription
                : MARGIN.form.createDescription
            }
          />
        }
      >
        <MarginForm margin={margin} onSuccess={close} />
      </CustomFormModalContent>
    </>
  )
}
