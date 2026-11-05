"use client"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { MARGIN } from "@/constants/margin"
import type { TransactionType } from "@/features/transaction-types/dto/schema"

import { useMarginMutation } from "../../hooks/use-margin-mutation"
import { toDeleteTitle } from "../../services/charges.utils"

// Au-delà, la liste des noms se résume en « + N autres ».
const LISTED_NAMES = 5

// Contenu de la confirmation de suppression, à ouvrir avec `role: "alertdialog"`. Pour une marge
// (action de ligne) comme pour plusieurs (sélection) : elle reçoit une liste. Une marge passe par
// `remove`, plusieurs par `removeMany` (deux routes). `onDeleted` vide la sélection de la page. Le
// toast part de la mutation ; `mutateAsync` lève en cas d'échec, la fenêtre reste alors ouverte.
export function DeleteMarginsModal({
  margins,
  onDeleted,
}: {
  margins: TransactionType[]
  onDeleted?: () => void
}) {
  const { remove, removeMany } = useMarginMutation()
  const listed = margins.slice(0, LISTED_NAMES)
  const hidden = margins.length - listed.length

  async function confirm() {
    if (margins.length === 1) await remove.mutateAsync(margins[0].id)
    else await removeMany.mutateAsync(margins.map((margin) => margin.id))
    onDeleted?.()
  }

  return (
    <ConfirmModalContent
      tone="destructive"
      title={toDeleteTitle(margins.length, MARGIN.dialog, "marges")}
      description={
        margins.length > 1
          ? MARGIN.dialog.deleteManyDescription
          : MARGIN.dialog.deleteDescription
      }
      confirmLabel={MARGIN.button.delete}
      pendingLabel={MARGIN.button.deleting}
      onConfirm={confirm}
    >
      <ul className="flex flex-col gap-1 rounded-md border border-lux-cream/12 bg-lux-surface-1 px-3.5 py-3 text-sm text-lux-text-soft">
        {listed.map((margin) => (
          <li key={margin.id}>{margin.name}</li>
        ))}
        {hidden > 0 ? (
          <li className="text-lux-text-dim">
            + {hidden} {MARGIN.dialog.others}
          </li>
        ) : null}
      </ul>
    </ConfirmModalContent>
  )
}
