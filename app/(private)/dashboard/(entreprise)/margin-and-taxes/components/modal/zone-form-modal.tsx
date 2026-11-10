"use client"

import { MapPinIcon } from "lucide-react"

import { CustomFormModalContent } from "@/components/shared/Modals/custom-form-modal-content"
import { IconModalHeader } from "@/components/shared/Modals/icon-modal-header"
import { SheetGrabber } from "@/components/shared/Modals/mobile-sheet"
import { ZONE } from "@/constants/zone"
import type { Zone } from "@/features/zones/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { ZoneForm } from "../form/zone-form"

// Contenu de la fenêtre d'ajout (sans `zone`) ou de modification d'un secteur, à passer à
// `useModalController().open()`. Le secteur est celui de la ligne à l'ouverture : la fenêtre garde cet
// instantané. Elle démonte son contenu fermée : le formulaire repart de champs vides (ou du secteur) à
// chaque ouverture, et se ferme à la réussite, jamais sur un échec : la saisie reste.
export function ZoneFormModal({ zone }: { zone?: Zone }) {
  const { close } = useModalController()

  return (
    <>
      <SheetGrabber />
      <CustomFormModalContent
        header={
          <IconModalHeader
            icon={MapPinIcon}
            title={zone ? ZONE.form.editTitle : ZONE.form.createTitle}
            description={
              zone ? ZONE.form.editDescription : ZONE.form.createDescription
            }
          />
        }
      >
        <ZoneForm zone={zone} onSuccess={close} />
      </CustomFormModalContent>
    </>
  )
}
