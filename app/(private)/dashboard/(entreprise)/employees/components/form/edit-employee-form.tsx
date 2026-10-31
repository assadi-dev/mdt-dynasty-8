"use client"

import { CheckIcon, InfoIcon } from "lucide-react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { Button } from "@/components/ui/button"
import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"
import { useModalLock } from "@/hooks/use-modal-lock"

import { useEditEmployeeForm } from "../../hooks/use-edit-employee-form"
import { useEmployeeGradeOptions } from "../../hooks/use-employee-grade-options"
import { EmployeeProfileFields } from "./employee-profile-fields"

// Formulaire « Modifier la fiche » (maquette `tZBT8`), en une seule étape : les mêmes champs que la
// fiche de l'ajout (`EmployeeProfileFields` : Nom / Prénom, Grade, Genre seul sur sa rangée, N°
// Téléphone / IBAN, pas de secteurs), préremplis, puis le rappel sur le grade. Un seul bouton :
// la croix de la fenêtre la ferme. Le grade est verrouillé quand l'utilisateur ne peut pas le
// changer (`canChangeRole` : `account:assign-role`) et pour une fiche sans compte, qui n'en a pas.
// Pendant l'envoi, la fenêtre ne se ferme pas (`useModalLock`).
export function EditEmployeeForm({
  employee,
  canChangeRole,
  onSuccess,
}: {
  employee: Employee
  canChangeRole: boolean
  onSuccess: () => void
}) {
  const { form, submit, isPending } = useEditEmployeeForm({
    employee,
    onSuccess,
  })
  useModalLock(isPending)

  const { options: gradeOptions, isReady: isGradesReady } =
    useEmployeeGradeOptions(employee.account?.role?.id)
  const hasAccount = employee.account !== null

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <EmployeeProfileFields
        control={form.control}
        gradeOptions={gradeOptions}
        gradeDisabled={!isGradesReady || !hasAccount || !canChangeRole}
        gradeRequired={hasAccount}
        gradePlaceholder={
          hasAccount ? EMPLOYEE.form.gradePlaceholder : EMPLOYEE.noGrade
        }
      >
        <p className="flex items-start gap-2 rounded-md border border-lux-gold/25 bg-lux-gold/8 px-3.5 py-2.5 text-xs text-lux-text-soft">
          <InfoIcon
            aria-hidden="true"
            className="mt-px size-3.5 shrink-0 text-lux-gold"
          />
          {EMPLOYEE.form.gradeNote}
        </p>
      </EmployeeProfileFields>

      <div className="flex sm:justify-end">
        <Button
          type="submit"
          disabled={isPending}
          className="h-10 rounded-md px-5 font-semibold"
        >
          {isPending ? <LoaderSpinner /> : <CheckIcon />}
          {isPending ? EMPLOYEE.button.saving : EMPLOYEE.button.submitUpdate}
        </Button>
      </div>
    </form>
  )
}
