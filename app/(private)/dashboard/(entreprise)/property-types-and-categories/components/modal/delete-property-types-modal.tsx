"use client"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { PROPERTY_TYPE } from "@/constants/property-type"
import type { PropertyType } from "@/features/property-types/dto/schema"

import { usePropertyTypeMutation } from "../../hooks/use-property-type-mutation"
import { toDeleteTitle } from "../../services/classification.utils"

// Au-delà, la liste des noms se résume en « + N autres ».
const LISTED_NAMES = 5

// Contenu de la confirmation de suppression, à ouvrir avec `role: "alertdialog"`. Pour un type (action de
// ligne) comme pour plusieurs (sélection) : elle reçoit une liste. Un type passe par `remove`, plusieurs par
// `removeMany` (deux routes). `onDeleted` vide la sélection de la page. Le toast part de la mutation ;
// `mutateAsync` lève en cas d'échec, la fenêtre reste alors ouverte.
export function DeletePropertyTypesModal({
  types,
  onDeleted,
}: {
  types: PropertyType[]
  onDeleted?: () => void
}) {
  const { remove, removeMany } = usePropertyTypeMutation()
  const listed = types.slice(0, LISTED_NAMES)
  const hidden = types.length - listed.length

  async function confirm() {
    if (types.length === 1) await remove.mutateAsync(types[0].id)
    else await removeMany.mutateAsync(types.map((type) => type.id))
    onDeleted?.()
  }

  return (
    <ConfirmModalContent
      tone="destructive"
      title={toDeleteTitle(
        types.length,
        PROPERTY_TYPE.dialog,
        "types de biens"
      )}
      description={
        types.length > 1
          ? PROPERTY_TYPE.dialog.deleteManyDescription
          : PROPERTY_TYPE.dialog.deleteDescription
      }
      confirmLabel={PROPERTY_TYPE.button.delete}
      pendingLabel={PROPERTY_TYPE.button.deleting}
      onConfirm={confirm}
    >
      <ul className="flex flex-col gap-1 rounded-md border border-lux-cream/12 bg-lux-surface-1 px-3.5 py-3 text-sm text-lux-text-soft">
        {listed.map((type) => (
          <li key={type.id}>{type.name}</li>
        ))}
        {hidden > 0 ? (
          <li className="text-lux-text-dim">
            + {hidden} {PROPERTY_TYPE.dialog.others}
          </li>
        ) : null}
      </ul>
    </ConfirmModalContent>
  )
}
