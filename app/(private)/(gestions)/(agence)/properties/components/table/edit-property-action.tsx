"use client"

import { PencilIcon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { PROPERTY } from "@/constants/property"
import type { Property } from "@/features/properties/dto/schema"

// Action de ligne « Modifier » : ouvre l'éditeur du bien.
export function EditPropertyAction({
  property,
  onRequest,
}: {
  property: Property
  onRequest: (property: Property) => void
}) {
  return (
    <DataTableAction
      icon={PencilIcon}
      label={PROPERTY.rowAction.edit}
      onClick={() => onRequest(property)}
    />
  )
}
