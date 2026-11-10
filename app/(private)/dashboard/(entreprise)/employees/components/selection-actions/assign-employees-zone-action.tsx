"use client"

import { MapPinIcon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"

// Action groupée « Affecter à un secteur » de la barre flottante. Elle n'affecte pas elle-même : elle demande la fenêtre
// de choix (`useAssignEmployeeZonesModal`), donc `preventDefault` garde la barre et la sélection ; la sélection se vide une
// fois l'affectation modifiée.
export function AssignEmployeesZoneAction({
  employees,
  onRequest,
}: {
  employees: Employee[]
  onRequest: (employees: Employee[]) => void
}) {
  return (
    <ActionBarItem
      onSelect={(event) => {
        event.preventDefault()
        onRequest(employees)
      }}
    >
      <MapPinIcon />
      {EMPLOYEE.button.assignZoneMany}
    </ActionBarItem>
  )
}
