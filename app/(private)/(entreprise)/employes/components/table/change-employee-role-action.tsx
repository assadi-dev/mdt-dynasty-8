"use client"

import { AwardIcon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"

// Action de ligne « Attribuer un grade » : ouvre la fenêtre qui montre le grade actuel et propose
// les autres.
export function ChangeEmployeeRoleAction({
  employee,
  onRequest,
}: {
  employee: Employee
  onRequest: (employee: Employee) => void
}) {
  return (
    <DataTableAction
      icon={AwardIcon}
      label={EMPLOYEE.rowAction.changeRole}
      onClick={() => onRequest(employee)}
    />
  )
}
