"use client"

import { AvatarModalHeader } from "@/components/shared/Modals/avatar-modal-header"
import { CustomFormModalContent } from "@/components/shared/Modals/custom-form-modal-content"
import { EMPLOYEE } from "@/constants/employee"
import { useModalController } from "@/hooks/use-modal-controller"

import { ChangeProfilePhotoForm } from "../form/change-profile-photo-form"

// Les réglages de `open()` de cette fenêtre : elle défile sur un écran court (le recadrage est le contenu le plus
// haut), et un faux clic à côté ne la ferme pas (une saisie en cours serait perdue).
export const CHANGE_PROFILE_PHOTO_MODAL = {
  size: "lg",
  contentClassName: "max-h-[calc(100dvh-2rem)] overflow-y-auto",
  disablePointerDismissal: true,
} as const

// Contenu de la fenêtre « Changer la photo » d'un employé, à passer à `useModalController().open()` avec
// `CHANGE_PROFILE_PHOTO_MODAL` : le bouton appareil photo de la carte de « Mon profil » (« Changer ma photo », par
// défaut) et le menu d'une ligne de la page Employés (`title`). La photo est celle de l'ouverture. Elle se ferme à
// la réussite, jamais sur un échec.
export function ChangeProfilePhotoModal({
  employeeId,
  name,
  photoUrl,
  title = EMPLOYEE.photoModal.title,
}: {
  employeeId: string
  name: string
  photoUrl: string | null
  title?: string
}) {
  const { close } = useModalController()

  return (
    <CustomFormModalContent
      header={
        <AvatarModalHeader
          fullName={name}
          src={photoUrl}
          title={title}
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
