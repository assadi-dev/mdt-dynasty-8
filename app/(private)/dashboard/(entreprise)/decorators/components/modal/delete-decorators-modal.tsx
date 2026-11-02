"use client"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { DECORATOR } from "@/constants/decorator"
import type { Decorator } from "@/features/decorators/dto/schema"
import { toFullName } from "@/lib/full-name"

import { useDecoratorMutation } from "../../hooks/use-decorator-mutation"
import { toDeleteTitle } from "../../services/decorators.utils"

// Au-delà, la liste des noms se résume en « + N autres ».
const LISTED_NAMES = 5

// Contenu de la confirmation de suppression, à ouvrir avec `role: "alertdialog"`. Pour un décorateur
// (action de ligne, panneau) comme pour plusieurs (sélection) : elle reçoit une liste. Un décorateur passe par
// `remove`, plusieurs par `removeMany` (deux routes). `onDeleted` vide la sélection de la page ou ferme le
// panneau. Le toast part de la mutation ; `mutateAsync` lève en cas d'échec, la fenêtre reste alors ouverte.
export function DeleteDecoratorsModal({
  decorators,
  onDeleted,
}: {
  decorators: Pick<Decorator, "id" | "firstName" | "lastName">[]
  onDeleted?: () => void
}) {
  const { remove, removeMany } = useDecoratorMutation()
  const listed = decorators.slice(0, LISTED_NAMES)
  const hidden = decorators.length - listed.length

  async function confirm() {
    if (decorators.length === 1) await remove.mutateAsync(decorators[0].id)
    else await removeMany.mutateAsync(decorators.map(({ id }) => id))
    onDeleted?.()
  }

  return (
    <ConfirmModalContent
      tone="destructive"
      title={toDeleteTitle(decorators.length)}
      description={
        decorators.length > 1
          ? DECORATOR.dialog.deleteManyDescription
          : DECORATOR.dialog.deleteDescription
      }
      confirmLabel={DECORATOR.button.delete}
      pendingLabel={DECORATOR.button.deleting}
      onConfirm={confirm}
    >
      <ul className="flex flex-col gap-1 rounded-md border border-lux-cream/12 bg-lux-surface-1 px-3.5 py-3 text-sm text-lux-text-soft">
        {listed.map((decorator) => (
          <li key={decorator.id}>{toFullName(decorator)}</li>
        ))}
        {hidden > 0 ? (
          <li className="text-lux-text-dim">
            + {hidden} {DECORATOR.dialog.others}
          </li>
        ) : null}
      </ul>
    </ConfirmModalContent>
  )
}
