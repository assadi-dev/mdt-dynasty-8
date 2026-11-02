"use client"

import { AvatarModalHeader } from "@/components/shared/Modals/avatar-modal-header"
import { CustomFormModalContent } from "@/components/shared/Modals/custom-form-modal-content"
import { EMPLOYEE } from "@/constants/employee"
import { useModalController } from "@/hooks/use-modal-controller"

import { ChangeProfilePhotoForm } from "../form/change-profile-photo-form"

// Contenu de la fenêtre « Changer ma photo » (bouton appareil photo de la carte de « Mon profil »), à passer à
// `useModalController().open()`. La photo est celle de l'ouverture. Elle se ferme à la réussite, jamais sur un
// échec.
export function ChangeProfilePhotoModal({
  employeeId,
  name,
  photoUrl,
}: {
  employeeId: string
  name: string
  photoUrl: string | null
}) {
  const { close } = useModalController()

  return (
    <CustomFormModalContent
      header={
        <AvatarModalHeader
          fullName={name}
          src={photoUrl}
          title={EMPLOYEE.photoModal.title}
          description={`${name} · ${EMPLOYEE.photoModal.description}`}
        />
      }
    >
      <ChangeProfilePhotoForm
        employeeId={employeeId}
        name={name}
        photoUrl={photoUrl}
        onSuccess={close}
      />
    </CustomFormModalContent>
  )
}
