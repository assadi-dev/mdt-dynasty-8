"use client"

import { CirclePlayIcon } from "lucide-react"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { EMPLOYEE } from "@/constants/employee"

import { useEmployeeMutation } from "../../hooks/use-employee-mutation"
import { toLiftTitle, toNamesSummary } from "../../services/employees.utils"
import type { EmployeeAccountTarget } from "../../types/employee"

// Contenu de la confirmation « Lever la suspension », à passer à `useModalController().open()`. Pour
// un employé (action de ligne) comme pour plusieurs (sélection) : elle reçoit une liste. Un employé
// passe par `lift`, plusieurs par `liftMany` (deux routes). `onLifted` vide la sélection de la page.
// Le toast part de la mutation ; `mutateAsync` lève en cas d'échec, la fenêtre reste alors ouverte.
export function LiftSuspensionsModal({
  employees,
  onLifted,
}: {
  employees: EmployeeAccountTarget[]
  onLifted?: () => void
}) {
  const { lift, liftMany } = useEmployeeMutation()

  async function confirm() {
    if (employees.length === 1) await lift.mutateAsync(employees[0].id)
    else await liftMany.mutateAsync(employees.map((employee) => employee.id))
    onLifted?.()
  }

  return (
    <ConfirmModalContent
      icon={CirclePlayIcon}
      title={toLiftTitle(employees.length)}
      description={
        employees.length > 1
          ? EMPLOYEE.lift.descriptionMany
          : EMPLOYEE.lift.description
      }
      confirmLabel={EMPLOYEE.button.confirmLift}
      pendingLabel={EMPLOYEE.button.lifting}
      onConfirm={confirm}
    >
      <p className="rounded-md border border-lux-cream/12 bg-lux-surface-1 px-3.5 py-3 text-sm text-lux-text-soft">
        {toNamesSummary(employees)}
      </p>
    </ConfirmModalContent>
  )
}
