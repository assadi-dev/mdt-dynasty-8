"use client"

import { Trash2Icon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"

// Action de ligne « Supprimer » : ouvrira la fenêtre de confirmation.
export function DeleteEmployeeAction({
  employee,
  onRequest,
}: {
  employee: Employee
  onRequest: (employee: Employee) => void
}) {
  return (
    <DataTableAction
      icon={Trash2Icon}
      label={EMPLOYEE.rowAction.delete}
      destructive
      onClick={() => onRequest(employee)}
    />
  )
}
