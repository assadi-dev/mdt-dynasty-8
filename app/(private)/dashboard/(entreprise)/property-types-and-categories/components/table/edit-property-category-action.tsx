"use client"

import { PencilIcon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { PROPERTY_CATEGORY } from "@/constants/property-category"
import type { PropertyCategory } from "@/features/property-categories/dto/schema"

// Action de ligne « Modifier » : ouvre le formulaire de la catégorie.
export function EditPropertyCategoryAction({
  category,
  onRequest,
}: {
  category: PropertyCategory
  onRequest: (category: PropertyCategory) => void
}) {
  return (
    <DataTableAction
      icon={PencilIcon}
      label={PROPERTY_CATEGORY.rowAction.edit}
      onClick={() => onRequest(category)}
    />
  )
}
