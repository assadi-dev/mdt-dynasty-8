"use client"

import { useMemo } from "react"

import { MOBILE_SHEET_CLASS } from "@/components/shared/Modals/mobile-sheet"
import type { PropertyCategory } from "@/features/property-categories/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { cn } from "@/lib/utils"

import { PropertyCategoryFormModal } from "../components/modal/property-category-form-modal"
import { useDeletePropertyCategoriesModal } from "./use-delete-property-categories-modal"

// Les actions du menu « ⋮ » d'une ligne. `edit` ouvre la fenêtre de la catégorie, `remove` la confirmation
// de suppression : la même que celle de l'action groupée de la sélection.
export function usePropertyCategoryRowActions() {
  const { open } = useModalController()
  const requestDelete = useDeletePropertyCategoriesModal()

  return useMemo(
    () => ({
      // Un formulaire ne se ferme pas par un faux clic à côté : la saisie serait perdue. 560 px de large,
      // comme les fenêtres de la page Marges et taxes.
      edit: (category: PropertyCategory) =>
        open({
          components: <PropertyCategoryFormModal category={category} />,
          size: "lg",
          contentClassName: cn("sm:max-w-[560px]", MOBILE_SHEET_CLASS),
          disablePointerDismissal: true,
        }),
      remove: (category: PropertyCategory) => requestDelete([category]),
    }),
    [open, requestDelete]
  )
}

export type PropertyCategoryRowActions = ReturnType<
  typeof usePropertyCategoryRowActions
>
