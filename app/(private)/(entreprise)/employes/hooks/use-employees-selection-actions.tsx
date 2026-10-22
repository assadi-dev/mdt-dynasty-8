"use client"

import type { Employee } from "@/features/employees/dto/schema"

import { useDeleteEmployeesModal } from "./use-delete-employees-modal"
import { useLiftSuspensionsModal } from "./use-lift-suspensions-modal"
import { useSuspendEmployeesModal } from "./use-suspend-employees-modal"

// Les actions groupées de la barre de sélection. `remove` ouvre la confirmation de suppression,
// `suspend` la fenêtre « Suspendre » et `lift` la confirmation « Lever la suspension » (les mêmes
// fenêtres que les actions de ligne) ; la sélection se vide (`onDeleted`, `onSuspended`, `onLifted`)
// une fois les employés supprimés, suspendus ou rouverts.
export function useEmployeesSelectionActions({
  onDeleted,
  onSuspended,
  onLifted,
}: {
  onDeleted: () => void
  onSuspended: () => void
  onLifted: () => void
}) {
  const requestDelete = useDeleteEmployeesModal()
  const requestSuspend = useSuspendEmployeesModal()
  const requestLift = useLiftSuspensionsModal()

  return {
    suspend: (employees: Employee[]) => requestSuspend(employees, onSuspended),
    lift: (employees: Employee[]) => requestLift(employees, onLifted),
    remove: (employees: Employee[]) => requestDelete(employees, onDeleted),
  }
}
