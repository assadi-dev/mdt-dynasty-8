"use client"

import { Trash2Icon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { PROPERTY_TYPE } from "@/constants/property-type"
import type { PropertyType } from "@/features/property-types/dto/schema"

// Action de ligne « Supprimer » : ouvre la fenêtre de confirmation (`useDeletePropertyTypesModal`), la même
// que celle de l'action groupée.
export function DeletePropertyTypeAction({
  type,
  onRequest,
}: {
  type: PropertyType
  onRequest: (type: PropertyType) => void
}) {
  return (
    <DataTableAction
      icon={Trash2Icon}
      label={PROPERTY_TYPE.rowAction.delete}
      destructive
      onClick={() => onRequest(type)}
    />
  )
}
