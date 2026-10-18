"use client"

import { HomeIcon, PencilIcon } from "lucide-react"

import { CustomFormModalContent } from "@/components/shared/Modals/custom-form-modal-content"
import { IconModalHeader } from "@/components/shared/Modals/icon-modal-header"
import { PROPERTY } from "@/constants/property"
import type { Property } from "@/features/properties/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { PropertyForm } from "../form/property-form"

// Contenu de la fenêtre d'ajout (sans `property`) ou de modification d'un bien, à passer à
// `useModalController().open()`. C'est le même `PropertyForm` que l'éditeur de la page : une
// liste ou une carte qui voudrait un ajout ou une modification rapide l'ouvre sans rien
// redéclarer. Elle se ferme à la réussite, jamais sur un échec : la saisie reste.
//
//   modal.open({ components: <PropertyFormModal />, size: "lg", disablePointerDismissal: true })
export function PropertyFormModal({ property }: { property?: Property }) {
  const { close } = useModalController()

  return (
    <CustomFormModalContent
      header={
        <IconModalHeader
          icon={property ? PencilIcon : HomeIcon}
          title={
            property ? PROPERTY.editor.editTitle : PROPERTY.editor.createTitle
          }
          description={
            property
              ? PROPERTY.editor.editDescription
              : PROPERTY.editor.createDescription
          }
        />
      }
    >
      <PropertyForm property={property} onSuccess={close} onCancel={close} />
    </CustomFormModalContent>
  )
}
