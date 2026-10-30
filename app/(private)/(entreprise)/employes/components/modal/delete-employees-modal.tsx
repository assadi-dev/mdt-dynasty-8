"use client"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { EMPLOYEE } from "@/constants/employee"
import { toFullName } from "@/lib/full-name"

import { useEmployeeMutation } from "../../hooks/use-employee-mutation"
import { toDeleteTitle } from "../../services/employees.utils"
import type { EmployeeAccountTarget } from "../../types/employee"

// Au-delà, la liste des noms se résume en « + N autres ».
const LISTED_NAMES = 5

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
  const listed = employees.slice(0, LISTED_NAMES)
  const hidden = employees.length - listed.length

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
      <ul className="flex flex-col gap-1 rounded-md border border-lux-cream/12 bg-lux-surface-1 px-3.5 py-3 text-sm text-lux-text-soft">
        {listed.map((employee) => (
          <li key={employee.id}>{toFullName(employee)}</li>
        ))}
        {hidden > 0 ? (
          <li className="text-lux-text-dim">
            + {hidden} {EMPLOYEE.dialog.others}
          </li>
        ) : null}
      </ul>
    </ConfirmModalContent>
  )
}
