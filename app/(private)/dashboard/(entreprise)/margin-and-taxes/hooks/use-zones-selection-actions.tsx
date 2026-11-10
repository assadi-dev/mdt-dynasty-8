"use client"

import type { ZoneWithUsage } from "@/features/zones/dto/schema"

import { useDeleteZonesModal } from "./use-delete-zones-modal"

// Les actions groupées de la barre de sélection. `remove` ouvre la confirmation de suppression (la
// même fenêtre que l'action de ligne) ; la sélection se vide (`onDeleted`) une fois les secteurs
// supprimés.
export function useZonesSelectionActions({
  onDeleted,
}: {
  onDeleted: () => void
}) {
  const requestDelete = useDeleteZonesModal()

  return {
    remove: (zones: ZoneWithUsage[]) => requestDelete(zones, onDeleted),
  }
}
