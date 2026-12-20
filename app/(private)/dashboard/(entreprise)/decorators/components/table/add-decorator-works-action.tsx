"use client"

import { ImagePlusIcon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { DECORATOR } from "@/constants/decorator"
import type { Decorator } from "@/features/decorators/dto/schema"

// Action de ligne « Ajouter des réalisations » : ouvre la fenêtre des réalisations directement sur la vue d'ajout
// (`decorator:update-works`).
export function AddDecoratorWorksAction({
  decorator,
  onRequest,
}: {
  decorator: Decorator
  onRequest: (decorator: Decorator) => void
}) {
  return (
    <DataTableAction
      icon={ImagePlusIcon}
      label={DECORATOR.rowAction.addWorks}
      onClick={() => onRequest(decorator)}
    />
  )
}
