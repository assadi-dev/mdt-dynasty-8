"use client"

import { EyeIcon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { PROPERTY_CATEGORY } from "@/constants/property-category"
import type { PropertyCategory } from "@/features/property-categories/dto/schema"

// Action groupée « Visible » de la barre flottante. Elle ne change rien elle-même : elle demande la fenêtre
// (`useSetPropertyCategoriesVisibilityModal`) où l'on choisit Oui ou Non, donc `preventDefault` garde la barre et
// la sélection ; la sélection se vide une fois la visibilité appliquée.
export function SetPropertyCategoriesVisibilityAction({
  categories,
  onRequest,
}: {
  categories: PropertyCategory[]
  onRequest: (categories: PropertyCategory[]) => void
}) {
  return (
    <ActionBarItem
      onSelect={(event) => {
        event.preventDefault()
        onRequest(categories)
      }}
    >
      <EyeIcon />
      {PROPERTY_CATEGORY.button.visibility}
    </ActionBarItem>
  )
}
