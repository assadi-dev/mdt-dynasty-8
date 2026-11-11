"use client"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { EMPLOYEE } from "@/constants/employee"

import { useEmployeeMutation } from "../../hooks/use-employee-mutation"
import { toDeleteTitle } from "../../services/employees.utils"
import type { EmployeeAccountTarget } from "../../types/employee"
import { EmployeeNamesList } from "./employee-names-list"

// Contenu de la confirmation de suppression, à ouvrir avec `role: "alertdialog"`. Pour un employé
// (action de ligne) comme pour plusieurs (sélection) : elle reçoit une liste. Un employé passe par
// `remove`, plusieurs par `removeMany` (deux routes). `onDeleted` vide la sélection de la page. Le
// toast part de la mutation ; `mutateAsync` lève en cas d'échec, la fenêtre reste alors ouverte.
export function DeleteEmployeesModal({
  employees,
  onDeleted,
}: {
  employees: EmployeeAccountTarget[]
  onDeleted?: () => void
}) {
  const { remove, removeMany } = useEmployeeMutation()

  async function confirm() {
    if (employees.length === 1) await remove.mutateAsync(employees[0].id)
    else await removeMany.mutateAsync(employees.map((employee) => employee.id))
    onDeleted?.()
  }

  return (
    <ConfirmModalContent
      tone="destructive"
      title={toDeleteTitle(employees.length)}
      description={
        employees.length > 1
          ? EMPLOYEE.dialog.deleteManyDescription
          : EMPLOYEE.dialog.deleteDescription
      }
      confirmLabel={EMPLOYEE.button.delete}
      pendingLabel={EMPLOYEE.button.deleting}
      onConfirm={confirm}
    >
      <EmployeeNamesList employees={employees} />
    </ConfirmModalContent>
  )
}
