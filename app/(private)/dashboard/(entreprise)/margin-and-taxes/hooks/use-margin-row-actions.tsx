"use client"

import { useMemo } from "react"

import type { TransactionType } from "@/features/transaction-types/dto/schema"
import { MOBILE_SHEET_CLASS } from "@/components/shared/Modals/mobile-sheet"
import { useModalController } from "@/hooks/use-modal-controller"
import { cn } from "@/lib/utils"

import { MarginFormModal } from "../components/modal/margin-form-modal"
import { useDeleteMarginsModal } from "./use-delete-margins-modal"

// Les actions du menu « ⋮ » d'une ligne. `edit` ouvre la fenêtre de la marge, `remove` la
// confirmation de suppression : la même que celle de l'action groupée de la sélection.
export function useMarginRowActions() {
  const { open } = useModalController()
  const requestDelete = useDeleteMarginsModal()

  return useMemo(
    () => ({
      // Un formulaire ne se ferme pas par un faux clic à côté : la saisie serait perdue. 560 px de
      // large (maquette `o9VV7`), un peu plus que `lg`.
      edit: (margin: TransactionType) =>
        open({
          components: <MarginFormModal margin={margin} />,
          size: "lg",
          contentClassName: cn("sm:max-w-[560px]", MOBILE_SHEET_CLASS),
          disablePointerDismissal: true,
        }),
      remove: (margin: TransactionType) => requestDelete([margin]),
    }),
    [open, requestDelete]
  )
}

export type MarginRowActions = ReturnType<typeof useMarginRowActions>
