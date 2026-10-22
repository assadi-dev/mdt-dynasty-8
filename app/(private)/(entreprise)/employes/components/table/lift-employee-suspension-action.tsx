"use client"

import { CirclePlayIcon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"

// Action de ligne « Lever la suspension » : ouvre la fenêtre de confirmation. Elle remplace
// « Suspendre » dans le menu d'un compte suspendu.
export function LiftEmployeeSuspensionAction({
  employee,
  onRequest,
}: {
  employee: Employee
  onRequest: (employee: Employee) => void
}) {
  return (
    <DataTableAction
      icon={CirclePlayIcon}
      label={EMPLOYEE.rowAction.lift}
      onClick={() => onRequest(employee)}
    />
  )
}
