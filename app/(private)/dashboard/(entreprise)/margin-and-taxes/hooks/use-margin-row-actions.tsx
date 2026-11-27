"use client"

import { useMemo } from "react"

import type { TransactionType } from "@/features/transaction-types/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import {
  MARGIN_FORM_MODAL_CLASS,
  MarginFormModal,
} from "../components/modal/margin-form-modal"
import { useAssignMarginZoneModal } from "./use-assign-margin-zone-modal"
import { useDeleteMarginsModal } from "./use-delete-margins-modal"

// Les actions du menu « ⋮ » d'une ligne. `edit` ouvre la fenêtre de la marge, `assignZone` celle du choix de
// son secteur, `remove` la confirmation de suppression : les deux dernières sont les mêmes que celles des
// actions groupées de la sélection.
export function useMarginRowActions({
  onRemoved,
}: {
  // La ligne vient d'être supprimée : la page la retire de la sélection (référence stable).
  onRemoved?: (id: string) => void
} = {}) {
  const { open } = useModalController()
  const requestAssignZone = useAssignMarginZoneModal()
  const requestDelete = useDeleteMarginsModal()

  return useMemo(
    () => ({
      // Un formulaire ne se ferme pas par un faux clic à côté : la saisie serait perdue. 560 px de
      // large (maquette `o9VV7`), un peu plus que `lg`.
      edit: (margin: TransactionType) =>
        open({
          components: <MarginFormModal margin={margin} />,
          size: "lg",
          contentClassName: MARGIN_FORM_MODAL_CLASS,
          disablePointerDismissal: true,
        }),
      assignZone: (margin: TransactionType) => requestAssignZone([margin]),
      remove: (margin: TransactionType) =>
        requestDelete([margin], () => onRemoved?.(margin.id)),
    }),
    [open, requestAssignZone, requestDelete, onRemoved]
  )
}

export type MarginRowActions = ReturnType<typeof useMarginRowActions>
