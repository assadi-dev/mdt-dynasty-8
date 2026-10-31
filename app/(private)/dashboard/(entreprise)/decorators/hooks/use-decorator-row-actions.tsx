"use client"

import { useMemo } from "react"

import type { Decorator } from "@/features/decorators/dto/schema"

import { useDeleteDecoratorsModal } from "./use-delete-decorators-modal"

// Les actions du menu « ⋮ » d'une ligne et du pied du panneau de détail. `remove` ouvre la confirmation de
// suppression, la même fenêtre que l'action groupée de la sélection ; `onDeleted` : ce qui suit la suppression
// (le panneau se ferme). « Modifier » et « Changer la photo » rejoindront ces actions avec le formulaire.
// Mêmes noms que les actions groupées de `use-decorators-selection-actions.tsx`, qui reçoivent une liste là où
// celles-ci reçoivent un décorateur.
export function useDecoratorRowActions() {
  const requestDelete = useDeleteDecoratorsModal()

  return useMemo(
    () => ({
      remove: (decorator: Decorator, onDeleted?: () => void) =>
        requestDelete([decorator], onDeleted),
    }),
    [requestDelete]
  )
}

export type DecoratorRowActions = ReturnType<typeof useDecoratorRowActions>
