"use client"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { GALLERY } from "@/constants/gallery"

import type { GalleryDraftCategory } from "../../types/gallery"

// Retirer une catégorie de la galerie : la catégorie de biens et ses biens restent, seul leur passage sur l'accueil
// change, et à la publication seulement (c'est le brouillon qui retire). Une confirmation, comme toute action qui
// fait disparaître quelque chose de la page.
export function RemoveCategoryModal({
  category,
  onRemove,
}: {
  category: GalleryDraftCategory
  onRemove: () => void
}) {
  return (
    <ConfirmModalContent
      title={GALLERY.removeCategory.title(category.name)}
      description={GALLERY.removeCategory.description(
        category.properties.length
      )}
      confirmLabel={GALLERY.removeCategory.submit}
      tone="destructive"
      onConfirm={async () => onRemove()}
    />
  )
}
