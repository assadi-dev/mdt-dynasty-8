"use client"

import { Trash2Icon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { ZONE } from "@/constants/zone"
import type { ZoneWithUsage } from "@/features/zones/dto/schema"

// Action de ligne « Supprimer » : ouvre la fenêtre de confirmation (`useDeleteZonesModal`), la même
// que celle de l'action groupée.
export function DeleteZoneAction({
  zone,
  onRequest,
}: {
  zone: ZoneWithUsage
  onRequest: (zone: ZoneWithUsage) => void
}) {
  return (
    <DataTableAction
      icon={Trash2Icon}
      label={ZONE.rowAction.delete}
      destructive
      onClick={() => onRequest(zone)}
    />
  )
}
