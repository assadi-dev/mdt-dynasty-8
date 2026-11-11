"use client"

import { Trash2Icon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { ZONE } from "@/constants/zone"
import type { ZoneWithUsage } from "@/features/zones/dto/schema"

// Action groupée « Supprimer » de la barre flottante. Elle ne supprime pas elle-même : elle demande la
// fenêtre de confirmation (`useDeleteZonesModal`), donc `preventDefault` garde la barre et la
// sélection ; la sélection se vide une fois les secteurs supprimés.
export function RemoveZonesAction({
  zones,
  onRequest,
}: {
  zones: ZoneWithUsage[]
  onRequest: (zones: ZoneWithUsage[]) => void
}) {
  return (
    <ActionBarItem
      variant="destructive"
      onSelect={(event) => {
        event.preventDefault()
        onRequest(zones)
      }}
    >
      <Trash2Icon />
      {ZONE.button.deleteMany}
    </ActionBarItem>
  )
}
