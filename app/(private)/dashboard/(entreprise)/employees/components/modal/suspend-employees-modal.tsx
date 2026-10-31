"use client"

import { CirclePauseIcon } from "lucide-react"

import { FormModalContent } from "@/components/shared/Modals/form-modal-content"
import { useModalController } from "@/hooks/use-modal-controller"

import { toNamesSummary, toSuspendTitle } from "../../services/employees.utils"
import { SuspendEmployeesForm } from "../form/suspend-employees-form"
import type { EmployeeAccountTarget } from "../../types/employee"

// Contenu de la fenêtre « Suspendre », à passer à `useModalController().open()`. Pour un employé
// (action de ligne) comme pour plusieurs (sélection) : elle reçoit une liste, dont elle garde
// l'instantané à l'ouverture. `onSuspended` s'exécute à la réussite (la sélection se vide). Elle se
// ferme à la réussite, jamais sur un échec : la saisie reste.
export function SuspendEmployeesModal({
  employees,
  onSuspended,
}: {
  employees: EmployeeAccountTarget[]
  onSuspended?: () => void
}) {
  const { close } = useModalController()

  return (
    <FormModalContent
      icon={CirclePauseIcon}
      title={toSuspendTitle(employees.length)}
      description={toNamesSummary(employees)}
    >
      <SuspendEmployeesForm
        employees={employees}
        onSuccess={() => {
          onSuspended?.()
          close()
        }}
      />
    </FormModalContent>
  )
}
