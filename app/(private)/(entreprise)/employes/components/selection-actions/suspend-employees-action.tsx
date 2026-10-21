"use client"

import { CirclePauseIcon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"

// Action groupée « Suspendre » de la barre flottante. Elle ne suspend pas elle-même : la page
// ouvrira une fenêtre (motif, durée), donc `preventDefault` garde la barre et la sélection.
export function SuspendEmployeesAction({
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
      <CirclePauseIcon />
      {EMPLOYEE.button.suspendMany}
    </ActionBarItem>
  )
}
