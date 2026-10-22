"use client"

import type { Employee } from "@/features/employees/dto/schema"

import { useDeleteEmployeesModal } from "./use-delete-employees-modal"
import { useSuspendEmployeesModal } from "./use-suspend-employees-modal"

// Les actions groupées de la barre de sélection. `remove` ouvre la confirmation de suppression et
// `suspend` la fenêtre « Suspendre » (les mêmes fenêtres que les actions de ligne) ; la sélection se
// vide (`onDeleted`, `onSuspended`) une fois les employés supprimés ou suspendus.
export function useEmployeesSelectionActions({
  onDeleted,
  onSuspended,
}: {
  onDeleted: () => void
  onSuspended: () => void
}) {
  const requestDelete = useDeleteEmployeesModal()
  const requestSuspend = useSuspendEmployeesModal()

  return {
    suspend: (employees: Employee[]) => requestSuspend(employees, onSuspended),
    remove: (employees: Employee[]) => requestDelete(employees, onDeleted),
  }
}
