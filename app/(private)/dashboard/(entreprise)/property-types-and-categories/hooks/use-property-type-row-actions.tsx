"use client"

import { useMemo } from "react"

import { MOBILE_SHEET_CLASS } from "@/components/shared/Modals/mobile-sheet"
import type { PropertyType } from "@/features/property-types/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { cn } from "@/lib/utils"

import { PropertyTypeFormModal } from "../components/modal/property-type-form-modal"
import { useDeletePropertyTypesModal } from "./use-delete-property-types-modal"

// Les actions du menu « ⋮ » d'une ligne. `edit` ouvre la fenêtre du type, `remove` la confirmation de
// suppression : la même que celle de l'action groupée de la sélection.
export function usePropertyTypeRowActions({
  onRemoved,
}: {
  // La ligne vient d'être supprimée : la page la retire de la sélection (référence stable).
  onRemoved?: (id: string) => void
} = {}) {
  const { open } = useModalController()
  const requestDelete = useDeletePropertyTypesModal()

  return useMemo(
    () => ({
      // Un formulaire ne se ferme pas par un faux clic à côté : la saisie serait perdue. 560 px de large,
      // comme les fenêtres de la page Marges et taxes.
      edit: (type: PropertyType) =>
        open({
          components: <PropertyTypeFormModal type={type} />,
          size: "lg",
          contentClassName: cn("sm:max-w-[560px]", MOBILE_SHEET_CLASS),
          disablePointerDismissal: true,
        }),
      remove: (type: PropertyType) =>
        requestDelete([type], () => onRemoved?.(type.id)),
    }),
    [open, requestDelete, onRemoved]
  )
}

export type PropertyTypeRowActions = ReturnType<
  typeof usePropertyTypeRowActions
>
