"use client"

import { PencilIcon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { DECORATOR } from "@/constants/decorator"
import type { Decorator } from "@/features/decorators/dto/schema"

// Action de ligne « Modifier » : ouvre la fenêtre « Modifier la fiche » (la même que l'ajout, préremplie).
export function EditDecoratorAction({
  decorator,
  onRequest,
}: {
  decorator: Decorator
  onRequest: (decorator: Decorator) => void
}) {
  return (
    <DataTableAction
      icon={PencilIcon}
      label={DECORATOR.rowAction.edit}
      onClick={() => onRequest(decorator)}
    />
  )
}
