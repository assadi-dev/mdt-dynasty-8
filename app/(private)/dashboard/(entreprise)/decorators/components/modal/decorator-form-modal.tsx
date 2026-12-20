"use client"

import { UserPlusIcon } from "lucide-react"

import { AvatarModalHeader } from "@/components/shared/Modals/avatar-modal-header"
import { CustomFormModalContent } from "@/components/shared/Modals/custom-form-modal-content"
import { IconModalHeader } from "@/components/shared/Modals/icon-modal-header"
import { DECORATOR } from "@/constants/decorator"
import type { Decorator } from "@/features/decorators/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { toFullName, toInitials } from "@/lib/full-name"

import type { DecoratorAbilities } from "../../types/decorator"
import { DecoratorForm } from "../form/decorator-form"

// Contenu de la fenêtre « Ajouter un décorateur » (sans `decorator`) ou « Modifier la fiche » (avec), à passer
// à `useModalController().open()` : la même fenêtre en étapes pour les deux, jamais une page à part. Le
// décorateur est celui de la ligne à l'ouverture : la fenêtre garde cet instantané. Elle démonte son contenu
// fermée : un ajout repart de champs vides à chaque ouverture. Elle se ferme à la réussite, jamais sur un
// échec : la saisie reste.
export function DecoratorFormModal({
  decorator,
  abilities,
}: {
  decorator?: Decorator
  abilities: Pick<
    DecoratorAbilities,
    "canUpdate" | "canUpdatePhoto" | "canUpdateWorks"
  >
}) {
  const { close } = useModalController()

  return (
    <CustomFormModalContent
      header={
        decorator ? (
          <AvatarModalHeader
            fullName={toFullName(decorator)}
            initials={toInitials(decorator)}
            src={decorator.photoUrl}
            title={DECORATOR.form.editTitle}
            description={toFullName(decorator)}
          />
        ) : (
          <IconModalHeader
            icon={UserPlusIcon}
            title={DECORATOR.form.createTitle}
            description={DECORATOR.form.createDescription}
          />
        )
      }
    >
      <DecoratorForm
        decorator={decorator}
        abilities={abilities}
        onSuccess={close}
      />
    </CustomFormModalContent>
  )
}
