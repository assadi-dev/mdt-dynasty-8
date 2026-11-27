"use client"

import { useMemo } from "react"

import type { Tax } from "@/features/taxes/dto/schema"
import { MOBILE_SHEET_CLASS } from "@/components/shared/Modals/mobile-sheet"
import { useModalController } from "@/hooks/use-modal-controller"
import { cn } from "@/lib/utils"

import { TaxFormModal } from "../components/modal/tax-form-modal"
import { useDeleteTaxesModal } from "./use-delete-taxes-modal"

// Les actions du menu « ⋮ » d'une ligne. `edit` ouvre la fenêtre de la taxe, `remove` la confirmation
// de suppression : la même que celle de l'action groupée de la sélection.
export function useTaxRowActions({
  onRemoved,
}: {
  // La ligne vient d'être supprimée : la page la retire de la sélection (référence stable).
  onRemoved?: (id: string) => void
} = {}) {
  const { open } = useModalController()
  const requestDelete = useDeleteTaxesModal()

  return useMemo(
    () => ({
      // Un formulaire ne se ferme pas par un faux clic à côté : la saisie serait perdue. 560 px de
      // large, comme la fenêtre des marges.
      edit: (tax: Tax) =>
        open({
          components: <TaxFormModal tax={tax} />,
          size: "lg",
          contentClassName: cn("sm:max-w-[560px]", MOBILE_SHEET_CLASS),
          disablePointerDismissal: true,
        }),
      remove: (tax: Tax) => requestDelete([tax], () => onRemoved?.(tax.id)),
    }),
    [open, requestDelete, onRemoved]
  )
}

export type TaxRowActions = ReturnType<typeof useTaxRowActions>
