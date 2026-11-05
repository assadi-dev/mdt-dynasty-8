"use client"

import { useModalController } from "@/hooks/use-modal-controller"

import { AddCategoryModal } from "../components/modal/add-category-modal"
import { AddPropertiesModal } from "../components/modal/add-properties-modal"
import { RemoveCategoryModal } from "../components/modal/remove-category-modal"
import type {
  GalleryDraft,
  GalleryDraftCategory,
  GalleryDraftProperty,
} from "../types/gallery"

// Les trois fenêtres de la page, ouvertes par la fenêtre unique de l'application (`useModalController`). Chacune reçoit
// le brouillon tel qu'il est à l'ouverture et rend son choix par un rappel : c'est la page qui change le brouillon.
export function useGalleryModals({
  draft,
  onAddCategory,
  onAddProperties,
  onRemoveCategory,
}: {
  draft: GalleryDraft
  onAddCategory: (category: { id: string; name: string }) => void
  onAddProperties: (
    categoryId: string,
    properties: GalleryDraftProperty[]
  ) => void
  onRemoveCategory: (categoryId: string) => void
}) {
  const { open } = useModalController()

  return {
    addCategory: () =>
      open({
        components: <AddCategoryModal draft={draft} onAdd={onAddCategory} />,
        size: "md",
        disablePointerDismissal: true,
      }),

    // La fenêtre est large : 5 cartes de 158 px sur une rangée (maquette `R28ZY`, 880 px).
    addProperties: (category: GalleryDraftCategory) =>
      open({
        components: (
          <AddPropertiesModal
            categoryId={category.id}
            draft={draft}
            onAdd={(properties) => onAddProperties(category.id, properties)}
          />
        ),
        size: "lg",
        contentClassName: "sm:max-w-[880px]",
        disablePointerDismissal: true,
      }),

    removeCategory: (category: GalleryDraftCategory) =>
      open({
        components: (
          <RemoveCategoryModal
            category={category}
            onRemove={() => onRemoveCategory(category.id)}
          />
        ),
        size: "md",
        role: "alertdialog",
      }),
  }
}
