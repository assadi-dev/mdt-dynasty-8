"use client"

import { Trash2Icon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { PROPERTY_CATEGORY } from "@/constants/property-category"
import type { PropertyCategory } from "@/features/property-categories/dto/schema"

// Action groupée « Supprimer » de la barre flottante. Elle ne supprime pas elle-même : elle demande la
// fenêtre de confirmation (`useDeletePropertyCategoriesModal`), donc `preventDefault` garde la barre et la
// sélection ; la sélection se vide une fois les catégories supprimées.
export function RemovePropertyCategoriesAction({
  categories,
  onRequest,
}: {
  categories: PropertyCategory[]
  onRequest: (categories: PropertyCategory[]) => void
}) {
  return (
    <ActionBarItem
      variant="destructive"
      onSelect={(event) => {
        event.preventDefault()
        onRequest(categories)
      }}
    >
      <Trash2Icon />
      {PROPERTY_CATEGORY.button.deleteMany}
    </ActionBarItem>
  )
}
