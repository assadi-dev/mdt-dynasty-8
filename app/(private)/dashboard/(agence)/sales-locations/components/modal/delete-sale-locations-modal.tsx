"use client"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { SALE_LOCATION } from "@/constants/sale-location"
import type { SaleLocation } from "@/features/sale-locations/dto/schema"
import { toFullName } from "@/lib/full-name"

import { useSaleLocationMutation } from "../../hooks/use-sale-location-mutation"
import { toDeleteTitle } from "../../services/sale-locations.utils"

// Au-delà, la liste des transactions se résume en « + N autres ».
const LISTED_NAMES = 5

// Contenu de la confirmation de suppression, à ouvrir avec `role: "alertdialog"`. Pour une transaction (action
// de ligne) comme pour plusieurs (sélection) : elle reçoit une liste. Une seule passe par `remove`, plusieurs
// par `removeMany` (deux routes). `onDeleted` vide la sélection de la page. Le toast part de la mutation ;
// `mutateAsync` lève en cas d'échec, la fenêtre reste alors ouverte.
export function DeleteSaleLocationsModal({
  saleLocations,
  onDeleted,
}: {
  saleLocations: SaleLocation[]
  onDeleted?: () => void
}) {
  const { remove, removeMany } = useSaleLocationMutation()
  const listed = saleLocations.slice(0, LISTED_NAMES)
  const hidden = saleLocations.length - listed.length

  async function confirm() {
    if (saleLocations.length === 1) {
      await remove.mutateAsync(saleLocations[0].id)
    } else {
      await removeMany.mutateAsync(
        saleLocations.map((saleLocation) => saleLocation.id)
      )
    }
    onDeleted?.()
  }

  return (
    <ConfirmModalContent
      tone="destructive"
      title={toDeleteTitle(saleLocations.length, SALE_LOCATION.dialog)}
      description={
        saleLocations.length > 1
          ? SALE_LOCATION.dialog.deleteManyDescription
          : SALE_LOCATION.dialog.deleteDescription
      }
      confirmLabel={SALE_LOCATION.button.delete}
      pendingLabel={SALE_LOCATION.button.deleting}
      onConfirm={confirm}
    >
      <ul className="flex flex-col gap-1 rounded-md border border-lux-cream/12 bg-lux-surface-1 px-3.5 py-3 text-sm text-lux-text-soft">
        {listed.map((saleLocation) => (
          <li key={saleLocation.id}>
            {saleLocation.property.name} — {toFullName(saleLocation.client)}
          </li>
        ))}
        {hidden > 0 ? (
          <li className="text-lux-text-dim">
            + {hidden} {SALE_LOCATION.dialog.others}
          </li>
        ) : null}
      </ul>
    </ConfirmModalContent>
  )
}
