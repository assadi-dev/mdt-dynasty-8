"use client"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { TAX } from "@/constants/tax"
import type { Tax } from "@/features/taxes/dto/schema"

import { useTaxMutation } from "../../hooks/use-tax-mutation"
import { toDeleteTitle } from "../../services/charges.utils"

// Au-delà, la liste des noms se résume en « + N autres ».
const LISTED_NAMES = 5

// Contenu de la confirmation de suppression, à ouvrir avec `role: "alertdialog"`. Pour une taxe
// (action de ligne) comme pour plusieurs (sélection) : elle reçoit une liste. Une taxe passe par
// `remove`, plusieurs par `removeMany` (deux routes). `onDeleted` vide la sélection de la page. Le
// toast part de la mutation ; `mutateAsync` lève en cas d'échec, la fenêtre reste alors ouverte.
export function DeleteTaxesModal({
  taxes,
  onDeleted,
}: {
  taxes: Tax[]
  onDeleted?: () => void
}) {
  const { remove, removeMany } = useTaxMutation()
  const listed = taxes.slice(0, LISTED_NAMES)
  const hidden = taxes.length - listed.length

  async function confirm() {
    if (taxes.length === 1) await remove.mutateAsync(taxes[0].id)
    else await removeMany.mutateAsync(taxes.map((tax) => tax.id))
    onDeleted?.()
  }

  return (
    <ConfirmModalContent
      tone="destructive"
      title={toDeleteTitle(taxes.length, TAX.dialog, "taxes")}
      description={
        taxes.length > 1
          ? TAX.dialog.deleteManyDescription
          : TAX.dialog.deleteDescription
      }
      confirmLabel={TAX.button.delete}
      pendingLabel={TAX.button.deleting}
      onConfirm={confirm}
    >
      <ul className="flex flex-col gap-1 rounded-md border border-lux-cream/12 bg-lux-surface-1 px-3.5 py-3 text-sm text-lux-text-soft">
        {listed.map((tax) => (
          <li key={tax.id}>{tax.name}</li>
        ))}
        {hidden > 0 ? (
          <li className="text-lux-text-dim">
            + {hidden} {TAX.dialog.others}
          </li>
        ) : null}
      </ul>
    </ConfirmModalContent>
  )
}
