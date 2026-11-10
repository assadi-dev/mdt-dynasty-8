"use client"

import type { TransactionType } from "@/features/transaction-types/dto/schema"

import { useAssignMarginZoneModal } from "./use-assign-margin-zone-modal"
import { useDeleteMarginsModal } from "./use-delete-margins-modal"

// Les actions groupées de la barre de sélection. `assignZone` ouvre la fenêtre de choix du secteur et `remove`
// la confirmation de suppression (les mêmes fenêtres que les actions de ligne) ; la sélection se vide
// (`onDone`) une fois le secteur affecté ou les marges supprimées.
export function useMarginsSelectionActions({ onDone }: { onDone: () => void }) {
  const requestAssignZone = useAssignMarginZoneModal()
  const requestDelete = useDeleteMarginsModal()

  return {
    assignZone: (margins: TransactionType[]) =>
      requestAssignZone(margins, onDone),
    remove: (margins: TransactionType[]) => requestDelete(margins, onDone),
  }
}
