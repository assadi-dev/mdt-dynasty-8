"use client"

import { CameraIcon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { DECORATOR } from "@/constants/decorator"
import type { Decorator } from "@/features/decorators/dto/schema"

// Action de ligne « Changer la photo » : ouvre la fenêtre de recadrage (`decorator:update-photo`).
export function ChangeDecoratorPhotoAction({
  decorator,
  onRequest,
}: {
  decorator: Decorator
  onRequest: (decorator: Decorator) => void
}) {
  return (
    <DataTableAction
      icon={CameraIcon}
      label={DECORATOR.rowAction.changePhoto}
      onClick={() => onRequest(decorator)}
    />
  )
}
