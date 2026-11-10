"use client"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { ZONE } from "@/constants/zone"
import type { ZoneWithUsage } from "@/features/zones/dto/schema"

import { useZoneMutation } from "../../hooks/use-zone-mutation"
import { toDeleteTitle } from "../../services/charges.utils"

// Au-delà, la liste des noms se résume en « + N autres ».
const LISTED_NAMES = 5

// Contenu de la confirmation de suppression, à ouvrir avec `role: "alertdialog"`. Pour un secteur
// (action de ligne) comme pour plusieurs (sélection) : elle reçoit une liste. Un secteur passe par
// `remove`, plusieurs par `removeMany` (deux routes). `onDeleted` vide la sélection de la page. Le
// toast part de la mutation ; `mutateAsync` lève en cas d'échec, la fenêtre reste alors ouverte.
export function DeleteZonesModal({
  zones,
  onDeleted,
}: {
  zones: ZoneWithUsage[]
  onDeleted?: () => void
}) {
  const { remove, removeMany } = useZoneMutation()
  const listed = zones.slice(0, LISTED_NAMES)
  const hidden = zones.length - listed.length

  async function confirm() {
    if (zones.length === 1) await remove.mutateAsync(zones[0].id)
    else await removeMany.mutateAsync(zones.map((zone) => zone.id))
    onDeleted?.()
  }

  return (
    <ConfirmModalContent
      tone="destructive"
      title={toDeleteTitle(zones.length, ZONE.dialog, "secteurs")}
      description={
        zones.length > 1
          ? ZONE.dialog.deleteManyDescription
          : ZONE.dialog.deleteDescription
      }
      confirmLabel={ZONE.button.delete}
      pendingLabel={ZONE.button.deleting}
      onConfirm={confirm}
    >
      <ul className="flex flex-col gap-1 rounded-md border border-lux-cream/12 bg-lux-surface-1 px-3.5 py-3 text-sm text-lux-text-soft">
        {listed.map((zone) => (
          <li key={zone.id}>
            {zone.name}
            {zone.transactionTypeCount > 0 ? (
              <span className="text-lux-alert-soft">
                {" "}
                · {ZONE.margins.usedBy} {zone.transactionTypeCount}{" "}
                {zone.transactionTypeCount > 1
                  ? ZONE.margins.many
                  : ZONE.margins.one}
                , {ZONE.dialog.inUse}
              </span>
            ) : null}
          </li>
        ))}
        {hidden > 0 ? (
          <li className="text-lux-text-dim">
            + {hidden} {ZONE.dialog.others}
          </li>
        ) : null}
      </ul>
    </ConfirmModalContent>
  )
}
