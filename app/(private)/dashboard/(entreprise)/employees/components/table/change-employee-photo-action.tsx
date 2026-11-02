"use client"

import { CameraIcon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"

// Action de ligne « Changer la photo » : ouvre la fenêtre de recadrage (carré 1:1). Exige `employee:update-photo`
// (ou `employee:*`) ou le rôle système (`canChangePhoto`) ; jamais en action groupée.
export function ChangeEmployeePhotoAction({
  employee,
  onRequest,
}: {
  employee: Employee
  onRequest: (employee: Employee) => void
}) {
  return (
    <DataTableAction
      icon={CameraIcon}
      label={EMPLOYEE.rowAction.changePhoto}
      onClick={() => onRequest(employee)}
    />
  )
}
