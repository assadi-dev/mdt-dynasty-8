"use client"

import { Trash2Icon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { MARGIN } from "@/constants/margin"
import type { TransactionType } from "@/features/transaction-types/dto/schema"

// Action groupée « Supprimer » de la barre flottante. Elle ne supprime pas elle-même : elle demande la
// fenêtre de confirmation (`useDeleteMarginsModal`), donc `preventDefault` garde la barre et la
// sélection ; la sélection se vide une fois les marges supprimées.
export function RemoveMarginsAction({
  margins,
  onRequest,
}: {
  margins: TransactionType[]
  onRequest: (margins: TransactionType[]) => void
}) {
  return (
    <ActionBarItem
      variant="destructive"
      onSelect={(event) => {
        event.preventDefault()
        onRequest(margins)
      }}
    >
      <Trash2Icon />
      {MARGIN.button.deleteMany}
    </ActionBarItem>
  )
}
