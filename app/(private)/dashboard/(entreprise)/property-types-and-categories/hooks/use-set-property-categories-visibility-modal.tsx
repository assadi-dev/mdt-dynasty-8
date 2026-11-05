"use client"

import { useCallback } from "react"

import type { PropertyCategory } from "@/features/property-categories/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { SetPropertyCategoriesVisibilityModal } from "../components/modal/set-property-categories-visibility-modal"

// Ouvre la fenêtre de l'action groupée « Visible » : l'interrupteur Oui / Non, puis « Appliquer ». `onDone`
// s'exécute une fois la visibilité appliquée (la sélection se vide). Un choix ne se perd pas par un faux clic à
// côté : un clic hors de la fenêtre ne la ferme pas.
export function useSetPropertyCategoriesVisibilityModal() {
  const { open } = useModalController()

  return useCallback(
    (categories: PropertyCategory[], onDone?: () => void) =>
      open({
        components: (
          <SetPropertyCategoriesVisibilityModal
            categories={categories}
            onDone={onDone}
          />
        ),
        size: "md",
        disablePointerDismissal: true,
      }),
    [open]
  )
}
