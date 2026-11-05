"use client"

import { EyeIcon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { PROPERTY_TYPE } from "@/constants/property-type"
import type { PropertyType } from "@/features/property-types/dto/schema"

// Action groupée « Visible » de la barre flottante. Elle ne change rien elle-même : elle demande la fenêtre
// (`useSetPropertyTypesVisibilityModal`) où l'on choisit Oui ou Non, donc `preventDefault` garde la barre et la
// sélection ; la sélection se vide une fois la visibilité appliquée.
export function SetPropertyTypesVisibilityAction({
  types,
  onRequest,
}: {
  types: PropertyType[]
  onRequest: (types: PropertyType[]) => void
}) {
  return (
    <ActionBarItem
      onSelect={(event) => {
        event.preventDefault()
        onRequest(types)
      }}
    >
      <EyeIcon />
      {PROPERTY_TYPE.button.visibility}
    </ActionBarItem>
  )
}
