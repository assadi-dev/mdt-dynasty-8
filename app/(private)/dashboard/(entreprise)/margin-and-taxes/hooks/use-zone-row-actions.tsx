"use client"

import { useMemo } from "react"

import { MOBILE_SHEET_CLASS } from "@/components/shared/Modals/mobile-sheet"
import type { Zone, ZoneWithUsage } from "@/features/zones/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { cn } from "@/lib/utils"

import { ZoneFormModal } from "../components/modal/zone-form-modal"
import { useDeleteZonesModal } from "./use-delete-zones-modal"

// Les actions du menu « ⋮ » d'une ligne. `edit` ouvre la fenêtre du secteur, `remove` la confirmation
// de suppression : la même que celle de l'action groupée de la sélection.
export function useZoneRowActions({
  onRemoved,
}: {
  // La ligne vient d'être supprimée : la page la retire de la sélection (référence stable).
  onRemoved?: (id: string) => void
} = {}) {
  const { open } = useModalController()
  const requestDelete = useDeleteZonesModal()

  return useMemo(
    () => ({
      // Un formulaire ne se ferme pas par un faux clic à côté : la saisie serait perdue. 560 px de
      // large, comme les fenêtres des marges et des taxes.
      edit: (zone: Zone) =>
        open({
          components: <ZoneFormModal zone={zone} />,
          size: "lg",
          contentClassName: cn("sm:max-w-[560px]", MOBILE_SHEET_CLASS),
          disablePointerDismissal: true,
        }),
      remove: (zone: ZoneWithUsage) =>
        requestDelete([zone], () => onRemoved?.(zone.id)),
    }),
    [open, requestDelete, onRemoved]
  )
}

export type ZoneRowActions = ReturnType<typeof useZoneRowActions>
