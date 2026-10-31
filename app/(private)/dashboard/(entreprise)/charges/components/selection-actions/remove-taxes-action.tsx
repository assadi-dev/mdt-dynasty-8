"use client"

import { Trash2Icon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { TAX } from "@/constants/tax"
import type { Tax } from "@/features/taxes/dto/schema"

// Action groupée « Supprimer » de la barre flottante. Elle ne supprime pas elle-même : elle demande la
// fenêtre de confirmation (`useDeleteTaxesModal`), donc `preventDefault` garde la barre et la
// sélection ; la sélection se vide une fois les taxes supprimées.
export function RemoveTaxesAction({
  taxes,
  onRequest,
}: {
  taxes: Tax[]
  onRequest: (taxes: Tax[]) => void
}) {
  return (
    <ActionBarItem
      variant="destructive"
      onSelect={(event) => {
        event.preventDefault()
        onRequest(taxes)
      }}
    >
      <Trash2Icon />
      {TAX.button.deleteMany}
    </ActionBarItem>
  )
}
