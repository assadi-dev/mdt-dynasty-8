"use client"

import { BanIcon, CircleCheckIcon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { PROPERTY } from "@/constants/property"
import type { Property } from "@/features/properties/dto/schema"

// Action groupée « Rendre disponible » ou « Rendre indisponible » de la barre flottante (`isAvailable` dit
// laquelle). Elle s'exécute tout de suite, sans confirmation ; `preventDefault` garde la barre et la sélection
// jusqu'au résultat (la page vide la sélection quand tout est passé). Désactivée pendant qu'une action groupée
// est en cours.
export function SetAvailablePropertiesAction({
  properties,
  isAvailable,
  disabled,
  onRequest,
}: {
  properties: Property[]
  isAvailable: boolean
  disabled?: boolean
  onRequest: (properties: Property[], isAvailable: boolean) => void
}) {
  const Icon = isAvailable ? CircleCheckIcon : BanIcon

  return (
    <ActionBarItem
      disabled={disabled}
      onSelect={(event) => {
        event.preventDefault()
        onRequest(properties, isAvailable)
      }}
    >
      <Icon />
      {isAvailable
        ? PROPERTY.bulk.makeAvailable
        : PROPERTY.bulk.makeUnavailable}
    </ActionBarItem>
  )
}
