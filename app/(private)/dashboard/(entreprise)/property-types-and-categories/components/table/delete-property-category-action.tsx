"use client"

import { Trash2Icon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { PROPERTY_CATEGORY } from "@/constants/property-category"
import type { PropertyCategory } from "@/features/property-categories/dto/schema"

// Action de ligne « Supprimer » : ouvre la fenêtre de confirmation (`useDeletePropertyCategoriesModal`), la
// même que celle de l'action groupée.
export function DeletePropertyCategoryAction({
  category,
  onRequest,
}: {
  category: PropertyCategory
  onRequest: (category: PropertyCategory) => void
}) {
  return (
    <DataTableAction
      icon={Trash2Icon}
      label={PROPERTY_CATEGORY.rowAction.delete}
      destructive
      onClick={() => onRequest(category)}
    />
  )
}
