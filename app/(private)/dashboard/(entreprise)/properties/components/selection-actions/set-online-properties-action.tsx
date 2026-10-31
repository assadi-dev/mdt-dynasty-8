"use client"

import { EyeIcon, EyeOffIcon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { PROPERTY } from "@/constants/property"
import type { Property } from "@/features/properties/dto/schema"

// Action groupée « Rendre visible » (mise en ligne dans le catalogue) ou « Masquer » de la barre flottante
// (`isOnline` dit laquelle). Elle s'exécute tout de suite, sans confirmation ; `preventDefault` garde la barre
// et la sélection jusqu'au résultat. Un bien sans photo ne se met pas en ligne : l'API le refuse seul, et le
// toast dit pourquoi. Désactivée pendant qu'une action groupée est en cours.
export function SetOnlinePropertiesAction({
  properties,
  isOnline,
  disabled,
  onRequest,
}: {
  properties: Property[]
  isOnline: boolean
  disabled?: boolean
  onRequest: (properties: Property[], isOnline: boolean) => void
}) {
  const Icon = isOnline ? EyeIcon : EyeOffIcon

  return (
    <ActionBarItem
      disabled={disabled}
      onSelect={(event) => {
        event.preventDefault()
        onRequest(properties, isOnline)
      }}
    >
      <Icon />
      {isOnline ? PROPERTY.bulk.makeOnline : PROPERTY.bulk.makeOffline}
    </ActionBarItem>
  )
}
