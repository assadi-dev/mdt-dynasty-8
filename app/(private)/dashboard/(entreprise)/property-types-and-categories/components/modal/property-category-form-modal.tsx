"use client"

import { TagsIcon } from "lucide-react"

import { CustomFormModalContent } from "@/components/shared/Modals/custom-form-modal-content"
import { IconModalHeader } from "@/components/shared/Modals/icon-modal-header"
import { SheetGrabber } from "@/components/shared/Modals/mobile-sheet"
import { PROPERTY_CATEGORY } from "@/constants/property-category"
import type { PropertyCategory } from "@/features/property-categories/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { PropertyCategoryForm } from "../form/property-category-form"

// Contenu de la fenêtre d'ajout (sans `category`) ou de modification d'une catégorie de bien, à passer à
// `useModalController().open()`. La catégorie est celle de la ligne à l'ouverture : la fenêtre garde cet
// instantané. Elle démonte son contenu fermée : le formulaire repart de champs vides (ou de la catégorie)
// à chaque ouverture, et se ferme à la réussite, jamais sur un échec : la saisie reste.
export function PropertyCategoryFormModal({
  category,
}: {
  category?: PropertyCategory
}) {
  const { close } = useModalController()

  return (
    <>
      <SheetGrabber />
      <CustomFormModalContent
        header={
          <IconModalHeader
            icon={TagsIcon}
            title={
              category
                ? PROPERTY_CATEGORY.form.editTitle
                : PROPERTY_CATEGORY.form.createTitle
            }
            description={
              category
                ? PROPERTY_CATEGORY.form.editDescription
                : PROPERTY_CATEGORY.form.createDescription
            }
          />
        }
      >
        <PropertyCategoryForm category={category} onSuccess={close} />
      </CustomFormModalContent>
    </>
  )
}
