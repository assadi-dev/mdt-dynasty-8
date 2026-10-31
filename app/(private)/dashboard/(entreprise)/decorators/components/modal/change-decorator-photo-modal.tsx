"use client"

import { AvatarModalHeader } from "@/components/shared/Modals/avatar-modal-header"
import { CustomFormModalContent } from "@/components/shared/Modals/custom-form-modal-content"
import { DECORATOR } from "@/constants/decorator"
import type { Decorator } from "@/features/decorators/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { toFullName, toInitials } from "@/lib/full-name"

import { ChangeDecoratorPhotoForm } from "../form/change-decorator-photo-form"

// Contenu de la fenêtre « Changer la photo » (menu « ⋮ » d'une ligne, pastille du panneau de détail), à passer
// à `useModalController().open()`. Le décorateur est celui de la ligne à l'ouverture. Elle se ferme à la
// réussite, jamais sur un échec.
export function ChangeDecoratorPhotoModal({
  decorator,
}: {
  decorator: Decorator
}) {
  const { close } = useModalController()

  return (
    <CustomFormModalContent
      header={
        <AvatarModalHeader
          fullName={toFullName(decorator)}
          initials={toInitials(decorator)}
          src={decorator.photoUrl}
          title={DECORATOR.photoModal.title}
          description={`${toFullName(decorator)} · ${DECORATOR.photoModal.description}`}
        />
      }
    >
      <ChangeDecoratorPhotoForm decorator={decorator} onSuccess={close} />
    </CustomFormModalContent>
  )
}
