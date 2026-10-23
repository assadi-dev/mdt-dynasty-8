"use client"

import { BookmarkIcon, BookmarkPlusIcon } from "lucide-react"

import { CustomFormModalContent } from "@/components/shared/Modals/custom-form-modal-content"
import { IconModalHeader } from "@/components/shared/Modals/icon-modal-header"
import { LINK } from "@/constants/link"
import type { Link } from "@/features/links/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { LinkForm } from "../form/link-form"

// Contenu de la fenêtre d'ajout (sans `link`) ou de modification d'un lien, à passer à
// `useModalController().open()`. La fenêtre démonte son contenu fermée : le formulaire repart de
// champs vides (ou du lien) à chaque ouverture. Elle se ferme à la réussite, jamais sur un échec :
// la saisie reste.
export function LinkFormModal({
  link,
  canPublish,
}: {
  link?: Link
  canPublish: boolean
}) {
  const { close } = useModalController()

  return (
    <CustomFormModalContent
      header={
        <IconModalHeader
          icon={link ? BookmarkIcon : BookmarkPlusIcon}
          title={link ? LINK.form.editTitle : LINK.form.createTitle}
          description={
            link ? LINK.form.editDescription : LINK.form.createDescription
          }
        />
      }
    >
      <LinkForm
        link={link}
        canPublish={canPublish}
        onSuccess={close}
        onCancel={close}
      />
    </CustomFormModalContent>
  )
}
