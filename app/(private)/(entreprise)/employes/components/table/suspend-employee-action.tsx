"use client"

import { CirclePauseIcon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"

// Action de ligne « Suspendre » : ouvrira la fenêtre (motif, durée).
export function SuspendEmployeeAction({
  employee,
  onRequest,
}: {
  employee: Employee
  onRequest: (employee: Employee) => void
}) {
  return (
    <DataTableAction
      icon={CirclePauseIcon}
      label={EMPLOYEE.rowAction.suspend}
      onClick={() => onRequest(employee)}
    />
  )
}
