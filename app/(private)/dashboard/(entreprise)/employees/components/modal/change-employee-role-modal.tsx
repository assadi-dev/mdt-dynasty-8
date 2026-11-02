"use client"

import { AwardIcon } from "lucide-react"

import { AvatarModalHeader } from "@/components/shared/Modals/avatar-modal-header"
import { CustomFormModalContent } from "@/components/shared/Modals/custom-form-modal-content"
import { FormModalContent } from "@/components/shared/Modals/form-modal-content"
import { EMPLOYEE } from "@/constants/employee"
import { useModalController } from "@/hooks/use-modal-controller"
import { toFullName, toInitials } from "@/lib/full-name"

import { toNamesSummary } from "../../services/employees.utils"
import type { EmployeeAccountTarget } from "../../types/employee"
import { ChangeEmployeeRoleForm } from "../form/change-employee-role-form"

// Contenu de la fenêtre « Attribuer un grade », à passer à `useModalController().open()`. Pour un
// employé (action de ligne) : son avatar, son nom et son « grade actuel » ; pour plusieurs (sélection) :
// leur nombre et leurs noms. Elle garde l'instantané pris à l'ouverture. `onChanged` s'exécute à la
// réussite (la sélection se vide). Elle se ferme à la réussite, jamais sur un échec : le choix reste.
export function ChangeEmployeeRoleModal({
  employees,
  onChanged,
}: {
  employees: EmployeeAccountTarget[]
  onChanged?: () => void
}) {
  const { close } = useModalController()
  const form = (
    <ChangeEmployeeRoleForm
      employees={employees}
      onSuccess={() => {
        onChanged?.()
        close()
      }}
    />
  )

  if (employees.length > 1) {
    return (
      <FormModalContent
        icon={AwardIcon}
        title={`${EMPLOYEE.changeRole.titleMany} ${employees.length} employés`}
        description={toNamesSummary(employees)}
      >
        {form}
      </FormModalContent>
    )
  }
  const [employee] = employees
  return (
    <CustomFormModalContent
      header={
        <AvatarModalHeader
          fullName={toFullName(employee)}
          initials={toInitials(employee)}
          src={employee.photoUrl}
          title={EMPLOYEE.changeRole.title}
          description={toFullName(employee)}
        />
      }
    >
      {form}
    </CustomFormModalContent>
  )
}
