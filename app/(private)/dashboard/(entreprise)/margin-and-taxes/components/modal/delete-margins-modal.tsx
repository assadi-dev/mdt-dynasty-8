"use client"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { MARGIN } from "@/constants/margin"
import type { TransactionType } from "@/features/transaction-types/dto/schema"

import { useMarginMutation } from "../../hooks/use-margin-mutation"
import { toDeleteTitle } from "../../services/charges.utils"
import { MarginNamesList } from "./margin-names-list"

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
      <MarginNamesList margins={margins} />
    </ConfirmModalContent>
  )
}
