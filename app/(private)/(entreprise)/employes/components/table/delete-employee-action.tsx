"use client"

import { Trash2Icon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"

// Action de ligne « Supprimer » : ouvre la fenêtre de confirmation (`useDeleteEmployeesModal`), la
// même que celle de l'action groupée.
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
