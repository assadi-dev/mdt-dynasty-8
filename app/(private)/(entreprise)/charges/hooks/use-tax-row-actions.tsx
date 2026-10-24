"use client"

import { useMemo } from "react"

import type { Tax } from "@/features/taxes/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { TaxFormModal } from "../components/modal/tax-form-modal"
import { useDeleteTaxesModal } from "./use-delete-taxes-modal"

// Les actions du menu « ⋮ » d'une ligne. `edit` ouvre la fenêtre de la taxe, `remove` la confirmation
// de suppression : la même que celle de l'action groupée de la sélection.
export function useTaxRowActions() {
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
          contentClassName: "sm:max-w-[560px]",
          disablePointerDismissal: true,
        }),
      remove: (tax: Tax) => requestDelete([tax]),
    }),
    [open, requestDelete]
  )
}

export type TaxRowActions = ReturnType<typeof useTaxRowActions>
