"use client"

import type { Employee } from "@/features/employees/dto/schema"

import { useAssignEmployeeZonesModal } from "./use-assign-employee-zones-modal"
import { useDeleteEmployeesModal } from "./use-delete-employees-modal"
import { useLiftSuspensionsModal } from "./use-lift-suspensions-modal"
import { useSuspendEmployeesModal } from "./use-suspend-employees-modal"

// Les actions groupées de la barre de sélection. `remove` ouvre la confirmation de suppression, `suspend` la fenêtre
// « Suspendre », `lift` la confirmation « Lever la suspension » et `assignZone` la fenêtre « Affecter à un secteur » (les
// mêmes fenêtres que les actions de ligne) ; la sélection se vide (`onDeleted`, `onSuspended`, `onLifted`, `onAssigned`)
// une fois les employés supprimés, suspendus, rouverts ou affectés.
export function useEmployeesSelectionActions({
  onDeleted,
  onSuspended,
  onLifted,
  onAssigned,
}: {
  onDeleted: () => void
  onSuspended: () => void
  onLifted: () => void
  onAssigned: () => void
}) {
  const requestDelete = useDeleteEmployeesModal()
  const requestSuspend = useSuspendEmployeesModal()
  const requestLift = useLiftSuspensionsModal()
  const requestAssignZone = useAssignEmployeeZonesModal()

  return {
    suspend: (employees: Employee[]) => requestSuspend(employees, onSuspended),
    lift: (employees: Employee[]) => requestLift(employees, onLifted),
    assignZone: (employees: Employee[]) =>
      requestAssignZone(employees, onAssigned),
    remove: (employees: Employee[]) => requestDelete(employees, onDeleted),
  }
}
