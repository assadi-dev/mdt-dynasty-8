"use client"

import { Building2Icon } from "lucide-react"

import { CustomFormModalContent } from "@/components/shared/Modals/custom-form-modal-content"
import { IconModalHeader } from "@/components/shared/Modals/icon-modal-header"
import { SheetGrabber } from "@/components/shared/Modals/mobile-sheet"
import { PROPERTY_TYPE } from "@/constants/property-type"
import type { PropertyType } from "@/features/property-types/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { PropertyTypeForm } from "../form/property-type-form"

// Contenu de la fenêtre d'ajout (sans `type`) ou de modification d'un type de bien, à passer à
// `useModalController().open()`. Le type est celui de la ligne à l'ouverture : la fenêtre garde cet
// instantané. Elle démonte son contenu fermée : le formulaire repart de champs vides (ou du type) à chaque
// ouverture, et se ferme à la réussite, jamais sur un échec : la saisie reste.
export function PropertyTypeFormModal({ type }: { type?: PropertyType }) {
  const { close } = useModalController()

  return (
    <>
      <SheetGrabber />
      <CustomFormModalContent
        header={
          <IconModalHeader
            icon={Building2Icon}
            title={
              type
                ? PROPERTY_TYPE.form.editTitle
                : PROPERTY_TYPE.form.createTitle
            }
            description={
              type
                ? PROPERTY_TYPE.form.editDescription
                : PROPERTY_TYPE.form.createDescription
            }
          />
        }
      >
        <PropertyTypeForm type={type} onSuccess={close} />
      </CustomFormModalContent>
    </>
  )
}
