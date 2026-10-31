"use client"

import { Trash2Icon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { DECORATOR } from "@/constants/decorator"
import type { Decorator } from "@/features/decorators/dto/schema"

// Action groupée « Supprimer » de la barre flottante. Elle ne supprime pas elle-même : elle demande la
// fenêtre de confirmation (`useDeleteDecoratorsModal`), donc `preventDefault` garde la barre et la
// sélection ; la sélection se vide une fois les décorateurs supprimés.
export function RemoveDecoratorsAction({
  decorators,
  onRequest,
}: {
  decorators: Decorator[]
  onRequest: (decorators: Decorator[]) => void
}) {
  return (
    <ActionBarItem
      variant="destructive"
      onSelect={(event) => {
        event.preventDefault()
        onRequest(decorators)
      }}
    >
      <Trash2Icon />
      {DECORATOR.button.deleteMany}
    </ActionBarItem>
  )
}
