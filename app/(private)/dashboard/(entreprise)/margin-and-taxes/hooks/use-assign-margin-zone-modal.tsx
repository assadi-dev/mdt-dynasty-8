"use client"

import { useCallback } from "react"

import type { TransactionType } from "@/features/transaction-types/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { AssignMarginZoneModal } from "../components/modal/assign-margin-zone-modal"

// Ouvre la fenêtre « Affecter à un secteur » : **une seule fenêtre**, partagée par l'action de ligne (une
// marge) et l'action groupée de la barre de sélection (plusieurs). `onAssigned` s'exécute une fois le secteur
// affecté (la sélection se vide). Un choix dans une liste : 480 px (`md`), et un faux clic à côté ne la ferme pas.
export function useAssignMarginZoneModal() {
  const { open } = useModalController()

  return useCallback(
    (margins: TransactionType[], onAssigned?: () => void) =>
      open({
        components: (
          <AssignMarginZoneModal margins={margins} onAssigned={onAssigned} />
        ),
        size: "md",
        disablePointerDismissal: true,
      }),
    [open]
  )
}
