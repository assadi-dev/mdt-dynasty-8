"use client"

import { CirclePauseIcon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"

// Action groupée « Suspendre » de la barre flottante. Elle ne suspend pas elle-même : elle demande la
// fenêtre de suspension (`useSuspendEmployeesModal`), donc `preventDefault` garde la barre et la
// sélection. La page ne la montre que s'il y a un compte actif parmi les cochés, et ne lui passe que
// ceux-là (`isSuspendable`).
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
