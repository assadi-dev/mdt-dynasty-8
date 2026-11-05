"use client"

import type { PropertyType } from "@/features/property-types/dto/schema"

import { useDeletePropertyTypesModal } from "./use-delete-property-types-modal"
import { useSetPropertyTypesVisibilityModal } from "./use-set-property-types-visibility-modal"

// Les actions groupées de la barre de sélection. `setVisibility` ouvre la fenêtre « Visible » (interrupteur
// Oui / Non), `remove` la confirmation de suppression (la même fenêtre que l'action de ligne) ; la sélection
// se vide (`onDone`) une fois l'action faite.
export function usePropertyTypesSelectionActions({
  onDone,
}: {
  onDone: () => void
}) {
  const requestDelete = useDeletePropertyTypesModal()
  const requestVisibility = useSetPropertyTypesVisibilityModal()

  return {
    setVisibility: (types: PropertyType[]) => requestVisibility(types, onDone),
    remove: (types: PropertyType[]) => requestDelete(types, onDone),
  }
}
