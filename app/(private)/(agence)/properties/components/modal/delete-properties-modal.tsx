"use client"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { PROPERTY } from "@/constants/property"
import type { Property } from "@/features/properties/dto/schema"

import { usePropertyMutation } from "../../hooks/use-property-mutation"
import { toDeleteTitle } from "../../services/properties.utils"

// Au-delà, la liste des noms se résume en « + N autres ».
const LISTED_NAMES = 5

// Contenu de la confirmation de suppression, à ouvrir avec `role: "alertdialog"`. Pour un bien (action de
// ligne, éditeur) comme pour plusieurs (sélection) : elle reçoit une liste. Un bien passe par `remove`,
// plusieurs par `removeMany` (deux routes). `onDeleted` dit à l'appelant ce qui suit (vider la sélection,
// revenir à la liste). Le toast part de la mutation ; `mutateAsync` lève en cas d'échec, la fenêtre reste
// alors ouverte.
export function DeletePropertiesModal({
  properties,
  onDeleted,
}: {
  properties: Property[]
  onDeleted?: () => void
}) {
  const { remove, removeMany } = usePropertyMutation()
  const listed = properties.slice(0, LISTED_NAMES)
  const hidden = properties.length - listed.length

  async function confirm() {
    if (properties.length === 1) await remove.mutateAsync(properties[0].id)
    else await removeMany.mutateAsync(properties.map((property) => property.id))
    onDeleted?.()
  }

  return (
    <ConfirmModalContent
      tone="destructive"
      title={toDeleteTitle(properties.length)}
      description={
        properties.length > 1
          ? PROPERTY.dialog.deleteManyDescription
          : PROPERTY.dialog.deleteDescription
      }
      confirmLabel={PROPERTY.button.delete}
      pendingLabel={PROPERTY.button.deleting}
      onConfirm={confirm}
    >
      <ul className="flex flex-col gap-1 rounded-md border border-lux-cream/12 bg-lux-surface-1 px-3.5 py-3 text-sm text-lux-text-soft">
        {listed.map((property) => (
          <li key={property.id}>{property.name}</li>
        ))}
        {hidden > 0 ? (
          <li className="text-lux-text-dim">
            + {hidden} {PROPERTY.dialog.others}
          </li>
        ) : null}
      </ul>
    </ConfirmModalContent>
  )
}
