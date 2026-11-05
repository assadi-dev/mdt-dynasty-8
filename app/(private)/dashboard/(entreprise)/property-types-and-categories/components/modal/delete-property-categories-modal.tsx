"use client"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { PROPERTY_CATEGORY } from "@/constants/property-category"
import type { PropertyCategory } from "@/features/property-categories/dto/schema"

import { usePropertyCategoryMutation } from "../../hooks/use-property-category-mutation"
import { toDeleteTitle } from "../../services/classification.utils"

// Au-delà, la liste des noms se résume en « + N autres ».
const LISTED_NAMES = 5

// Contenu de la confirmation de suppression, à ouvrir avec `role: "alertdialog"`. Pour une catégorie
// (action de ligne) comme pour plusieurs (sélection) : elle reçoit une liste. Une catégorie passe par
// `remove`, plusieurs par `removeMany` (deux routes). `onDeleted` vide la sélection de la page. Le toast part
// de la mutation ; `mutateAsync` lève en cas d'échec, la fenêtre reste alors ouverte.
export function DeletePropertyCategoriesModal({
  categories,
  onDeleted,
}: {
  categories: PropertyCategory[]
  onDeleted?: () => void
}) {
  const { remove, removeMany } = usePropertyCategoryMutation()
  const listed = categories.slice(0, LISTED_NAMES)
  const hidden = categories.length - listed.length

  async function confirm() {
    if (categories.length === 1) await remove.mutateAsync(categories[0].id)
    else await removeMany.mutateAsync(categories.map((category) => category.id))
    onDeleted?.()
  }

  return (
    <ConfirmModalContent
      tone="destructive"
      title={toDeleteTitle(
        categories.length,
        PROPERTY_CATEGORY.dialog,
        "catégories de biens"
      )}
      description={
        categories.length > 1
          ? PROPERTY_CATEGORY.dialog.deleteManyDescription
          : PROPERTY_CATEGORY.dialog.deleteDescription
      }
      confirmLabel={PROPERTY_CATEGORY.button.delete}
      pendingLabel={PROPERTY_CATEGORY.button.deleting}
      onConfirm={confirm}
    >
      <ul className="flex flex-col gap-1 rounded-md border border-lux-cream/12 bg-lux-surface-1 px-3.5 py-3 text-sm text-lux-text-soft">
        {listed.map((category) => (
          <li key={category.id}>{category.name}</li>
        ))}
        {hidden > 0 ? (
          <li className="text-lux-text-dim">
            + {hidden} {PROPERTY_CATEGORY.dialog.others}
          </li>
        ) : null}
      </ul>
    </ConfirmModalContent>
  )
}
