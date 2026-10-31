"use client"

import { Trash2Icon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { PROPERTY } from "@/constants/property"
import type { Property } from "@/features/properties/dto/schema"

// Action groupée « Supprimer » de la barre flottante. Elle ne supprime pas elle-même : elle demande la
// fenêtre de confirmation (`useDeletePropertiesModal`), donc `preventDefault` garde la barre et la sélection ;
// la sélection se vide une fois les biens supprimés.
export function RemovePropertiesAction({
  properties,
  onRequest,
}: {
  properties: Property[]
  onRequest: (properties: Property[]) => void
}) {
  return (
    <ActionBarItem
      variant="destructive"
      onSelect={(event) => {
        event.preventDefault()
        onRequest(properties)
      }}
    >
      <Trash2Icon />
      {PROPERTY.button.deleteMany}
    </ActionBarItem>
  )
}
