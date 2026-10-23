"use client"

import { Trash2Icon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"

// Action groupée « Supprimer » de la barre flottante. Elle ne supprime pas elle-même : elle demande
// la fenêtre de confirmation (`useDeleteEmployeesModal`), donc `preventDefault` garde la barre et la
// sélection ; la sélection se vide une fois les employés supprimés.
export function RemoveEmployeesAction({
  employees,
  onRequest,
}: {
  employees: Employee[]
  onRequest: (employees: Employee[]) => void
}) {
  return (
    <ActionBarItem
      variant="destructive"
      onSelect={(event) => {
        event.preventDefault()
        onRequest(employees)
      }}
    >
      <Trash2Icon />
      {EMPLOYEE.button.deleteMany}
    </ActionBarItem>
  )
}
