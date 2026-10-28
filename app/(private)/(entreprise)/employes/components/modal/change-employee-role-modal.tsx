"use client"

import { AvatarModalHeader } from "@/components/shared/Modals/avatar-modal-header"
import { CustomFormModalContent } from "@/components/shared/Modals/custom-form-modal-content"
import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { toFullName, toInitials } from "@/lib/full-name"

import { ChangeEmployeeRoleForm } from "../form/change-employee-role-form"

// Contenu de la fenêtre « Attribuer un grade », à passer à `useModalController().open()`. L'employé
// est celui de la ligne à l'ouverture : la fenêtre garde cet instantané, donc le « grade actuel »
// qu'elle affiche. Elle se ferme à la réussite, jamais sur un échec : le choix reste.
export function ChangeEmployeeRoleModal({ employee }: { employee: Employee }) {
  const { close } = useModalController()

  return (
    <CustomFormModalContent
      header={
        <AvatarModalHeader
          fullName={toFullName(employee)}
          initials={toInitials(employee)}
          title={EMPLOYEE.changeRole.title}
          description={toFullName(employee)}
        />
      }
    >
      <ChangeEmployeeRoleForm employee={employee} onSuccess={close} />
    </CustomFormModalContent>
  )
}
