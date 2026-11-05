"use client"

import { useCallback } from "react"

import type { PropertyType } from "@/features/property-types/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { SetPropertyTypesVisibilityModal } from "../components/modal/set-property-types-visibility-modal"

// Ouvre la fenêtre de l'action groupée « Visible » : l'interrupteur Oui / Non, puis « Appliquer ». `onDone`
// s'exécute une fois la visibilité appliquée (la sélection se vide). Un choix ne se perd pas par un faux clic à
// côté : un clic hors de la fenêtre ne la ferme pas.
export function useSetPropertyTypesVisibilityModal() {
  const { open } = useModalController()

  return useCallback(
    (types: PropertyType[], onDone?: () => void) =>
      open({
        components: (
          <SetPropertyTypesVisibilityModal types={types} onDone={onDone} />
        ),
        size: "md",
        disablePointerDismissal: true,
      }),
    [open]
  )
}
