"use client"

import { UserPlusIcon } from "lucide-react"

import { CustomFormModalContent } from "@/components/shared/Modals/custom-form-modal-content"
import { IconModalHeader } from "@/components/shared/Modals/icon-modal-header"
import { EMPLOYEE } from "@/constants/employee"
import { useModalController } from "@/hooks/use-modal-controller"

import { EmployeeForm } from "../form/employee-form"

// Contenu de la fenêtre « Ajouter un employé », à passer à `useModalController().open()`. La
// fenêtre démonte son contenu fermée : le formulaire repart de champs vides et d'un nouveau mot
// de passe à chaque ouverture. Elle se ferme à la réussite, jamais sur un échec : la saisie reste.
export function EmployeeFormModal() {
  const { close } = useModalController()

  return (
    <CustomFormModalContent
      header={
        <IconModalHeader
          icon={UserPlusIcon}
          title={EMPLOYEE.form.createTitle}
          description={EMPLOYEE.form.createDescription}
        />
      }
    >
      <EmployeeForm onSuccess={close} />
    </CustomFormModalContent>
  )
}
