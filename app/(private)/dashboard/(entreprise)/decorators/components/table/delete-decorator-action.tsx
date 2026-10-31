"use client"

import { Trash2Icon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { DECORATOR } from "@/constants/decorator"
import type { Decorator } from "@/features/decorators/dto/schema"

// Action de ligne « Supprimer » : ouvre la fenêtre de confirmation (`useDeleteDecoratorsModal`), la même
// que celle de l'action groupée.
export function DeleteDecoratorAction({
  decorator,
  onRequest,
}: {
  decorator: Decorator
  onRequest: (decorator: Decorator) => void
}) {
  return (
    <DataTableAction
      icon={Trash2Icon}
      label={DECORATOR.rowAction.delete}
      destructive
      onClick={() => onRequest(decorator)}
    />
  )
}
