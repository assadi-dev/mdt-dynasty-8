"use client"

import { AvatarModalHeader } from "@/components/shared/Modals/avatar-modal-header"
import { CustomFormModalContent } from "@/components/shared/Modals/custom-form-modal-content"
import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { toFullName, toInitials } from "@/lib/full-name"

import { EditEmployeeForm } from "../form/edit-employee-form"

// Contenu de la fenêtre « Modifier la fiche », à passer à `useModalController().open()`. L'employé
// est celui de la ligne à l'ouverture : la fenêtre garde cet instantané. Elle se ferme à la
// réussite, jamais sur un échec : la saisie reste.
export function EditEmployeeModal({
  employee,
  canChangeRole,
}: {
  employee: Employee
  canChangeRole: boolean
}) {
  const { close } = useModalController()

  return (
    <CustomFormModalContent
      header={
        <AvatarModalHeader
          fullName={toFullName(employee)}
          initials={toInitials(employee)}
          src={employee.photoUrl}
          title={EMPLOYEE.form.editTitle}
          description={toFullName(employee)}
        />
      }
    >
      <EditEmployeeForm
        employee={employee}
        canChangeRole={canChangeRole}
        onSuccess={close}
      />
    </CustomFormModalContent>
  )
}
