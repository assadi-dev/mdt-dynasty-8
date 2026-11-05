"use client"

import { Trash2Icon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { PROPERTY_TYPE } from "@/constants/property-type"
import type { PropertyType } from "@/features/property-types/dto/schema"

// Action groupée « Supprimer » de la barre flottante. Elle ne supprime pas elle-même : elle demande la
// fenêtre de confirmation (`useDeletePropertyTypesModal`), donc `preventDefault` garde la barre et la
// sélection ; la sélection se vide une fois les types supprimés.
export function RemovePropertyTypesAction({
  types,
  onRequest,
}: {
  types: PropertyType[]
  onRequest: (types: PropertyType[]) => void
}) {
  return (
    <ActionBarItem
      variant="destructive"
      onSelect={(event) => {
        event.preventDefault()
        onRequest(types)
      }}
    >
      <Trash2Icon />
      {PROPERTY_TYPE.button.deleteMany}
    </ActionBarItem>
  )
}
