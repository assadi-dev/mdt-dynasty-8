"use client"

import { PencilIcon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { PROPERTY_TYPE } from "@/constants/property-type"
import type { PropertyType } from "@/features/property-types/dto/schema"

// Action de ligne « Modifier » : ouvre le formulaire du type.
export function EditPropertyTypeAction({
  type,
  onRequest,
}: {
  type: PropertyType
  onRequest: (type: PropertyType) => void
}) {
  return (
    <DataTableAction
      icon={PencilIcon}
      label={PROPERTY_TYPE.rowAction.edit}
      onClick={() => onRequest(type)}
    />
  )
}
