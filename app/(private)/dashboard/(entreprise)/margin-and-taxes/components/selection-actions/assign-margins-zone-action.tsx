"use client"

import { MapPinIcon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { MARGIN } from "@/constants/margin"
import type { TransactionType } from "@/features/transaction-types/dto/schema"

// Action groupée « Affecter à un secteur » de la barre flottante. Elle n'affecte pas elle-même : elle demande la
// fenêtre de choix (`useAssignMarginZoneModal`), donc `preventDefault` garde la barre et la sélection ; la
// sélection se vide une fois le secteur affecté.
export function AssignMarginsZoneAction({
  margins,
  onRequest,
}: {
  margins: TransactionType[]
  onRequest: (margins: TransactionType[]) => void
}) {
  return (
    <ActionBarItem
      onSelect={(event) => {
        event.preventDefault()
        onRequest(margins)
      }}
    >
      <MapPinIcon />
      {MARGIN.button.assignZone}
    </ActionBarItem>
  )
}
