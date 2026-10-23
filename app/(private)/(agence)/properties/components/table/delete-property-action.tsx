"use client"

import { Trash2Icon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { PROPERTY } from "@/constants/property"
import type { Property } from "@/features/properties/dto/schema"

// Action de ligne « Supprimer » : ouvre la fenêtre de confirmation (`useDeletePropertiesModal`), la même que
// celle de l'action groupée. Toujours la dernière du menu.
export function DeletePropertyAction({
  property,
  onRequest,
}: {
  property: Property
  onRequest: (property: Property) => void
}) {
  return (
    <DataTableAction
      icon={Trash2Icon}
      label={PROPERTY.rowAction.delete}
      destructive
      onClick={() => onRequest(property)}
    />
  )
}
