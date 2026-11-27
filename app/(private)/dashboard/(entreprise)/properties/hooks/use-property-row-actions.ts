"use client"

import { useRouter } from "next/navigation"
import { useMemo } from "react"

import { APP_PAGES } from "@/core/page-and-routes"
import type { Property } from "@/features/properties/dto/schema"

import { useDeletePropertiesModal } from "./use-delete-properties-modal"

// Les actions du menu « ⋮ » d'un bien (tableau et cartes). `edit` ouvre l'éditeur (une page, pas une
// fenêtre : le bien se modifie en quatre étapes) ; `remove` ouvre la confirmation de suppression, la même
// fenêtre que l'action groupée de la sélection.
export function usePropertyRowActions({
  onRemoved,
}: {
  // La ligne vient d'être supprimée : la page la retire de la sélection (référence stable).
  onRemoved?: (id: string) => void
} = {}) {
  const router = useRouter()
  const requestDelete = useDeletePropertiesModal()

  return useMemo(
    () => ({
      edit: (property: Property) =>
        router.push(APP_PAGES.propertyEditor(property.id).path),
      remove: (property: Property) =>
        requestDelete([property], () => onRemoved?.(property.id)),
    }),
    [router, requestDelete, onRemoved]
  )
}

export type PropertyRowActions = ReturnType<typeof usePropertyRowActions>
