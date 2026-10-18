"use client"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { PROPERTY } from "@/constants/property"
import type { Property } from "@/features/properties/dto/schema"

import { usePropertyMutation } from "../../hooks/use-property-mutation"

// Contenu de la confirmation de suppression d'un bien, à ouvrir avec `role: "alertdialog"`.
// `onDeleted` dit à l'appelant ce qui suit (retour à la liste). Le toast part de la mutation ;
// `mutateAsync` lève en cas d'échec, la fenêtre reste alors ouverte. Quand la liste permettra de
// sélectionner plusieurs biens, elle recevra une liste comme `DeleteClientsModal`.
export function DeletePropertyModal({
  property,
  onDeleted,
}: {
  property: Property
  onDeleted: () => void
}) {
  const { remove } = usePropertyMutation()

  async function confirm() {
    await remove.mutateAsync(property.id)
    onDeleted()
  }

  return (
    <ConfirmModalContent
      tone="destructive"
      title={PROPERTY.dialog.deleteTitle}
      description={PROPERTY.dialog.deleteDescription}
      confirmLabel={PROPERTY.button.delete}
      pendingLabel={PROPERTY.button.deleting}
      onConfirm={confirm}
    >
      <p className="rounded-md border border-lux-cream/12 bg-lux-surface-1 px-3.5 py-3 text-sm text-lux-text-soft">
        {property.name}
      </p>
    </ConfirmModalContent>
  )
}
