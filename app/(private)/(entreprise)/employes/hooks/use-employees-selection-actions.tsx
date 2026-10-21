"use client"

import type { Employee } from "@/features/employees/dto/schema"

import { useDeleteEmployeesModal } from "./use-delete-employees-modal"

// Les actions groupées de la barre de sélection. `remove` ouvre la confirmation de suppression (la
// même fenêtre que l'action de ligne) et vide la sélection (`onDeleted`) une fois les employés
// supprimés. `suspend` **n'est pas encore branché** : il ne fait rien, il attend le blocage (motif
// et durée, avec la page Comptes).
export function useEmployeesSelectionActions({
  onDeleted,
}: {
  onDeleted: () => void
}) {
  const requestDelete = useDeleteEmployeesModal()

  return {
    suspend: (_employees: Employee[]) => {},
    remove: (employees: Employee[]) => requestDelete(employees, onDeleted),
  }
}
