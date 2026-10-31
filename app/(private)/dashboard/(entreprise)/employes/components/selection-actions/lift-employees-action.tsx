"use client"

import { CirclePlayIcon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"

// Action groupée « Lever la suspension » de la barre flottante. Elle ne lève rien elle-même : elle
// demande la fenêtre de confirmation (`useLiftSuspensionsModal`), donc `preventDefault` garde la
// barre et la sélection ; la sélection se vide une fois les suspensions levées. La page ne la montre
// que s'il y a un compte suspendu parmi les cochés, et ne lui passe que ceux-là (`isLiftable`).
export function LiftEmployeesAction({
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
      <CirclePlayIcon />
      {EMPLOYEE.button.liftMany}
    </ActionBarItem>
  )
}
