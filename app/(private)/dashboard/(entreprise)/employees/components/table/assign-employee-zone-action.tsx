"use client"

import { MapPinIcon } from "lucide-react"

import { DataTableAction } from "@/components/shared/DataTable/data-table-row-actions"
import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"

// Action de ligne « Affecter à un secteur » : ouvre la fenêtre de choix des secteurs de l'employé
// (`useAssignEmployeeZonesModal`), la même que celle de l'action groupée.
export function AssignEmployeeZoneAction({
  employee,
  onRequest,
}: {
  employee: Employee
  onRequest: (employee: Employee) => void
}) {
  return (
    <DataTableAction
      icon={MapPinIcon}
      label={EMPLOYEE.rowAction.assignZone}
      onClick={() => onRequest(employee)}
    />
  )
}
