"use client"

import { PencilIcon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { ZONE } from "@/constants/zone"
import type { Zone } from "@/features/zones/dto/schema"

// Action de ligne « Modifier » : ouvre le formulaire du secteur.
export function EditZoneAction({
  zone,
  onRequest,
}: {
  zone: Zone
  onRequest: (zone: Zone) => void
}) {
  return (
    <DataTableAction
      icon={PencilIcon}
      label={ZONE.rowAction.edit}
      onClick={() => onRequest(zone)}
    />
  )
}
