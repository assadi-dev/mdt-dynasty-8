"use client"

import { PencilIcon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"

// Action de ligne « Modifier » : ouvrira le formulaire de la fiche.
export function EditEmployeeAction({
  employee,
  onRequest,
}: {
  employee: Employee
  onRequest: (employee: Employee) => void
}) {
  return (
    <DataTableAction
      icon={PencilIcon}
      label={EMPLOYEE.rowAction.edit}
      onClick={() => onRequest(employee)}
    />
  )
}
