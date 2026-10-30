"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useMemo } from "react"
import { useForm } from "react-hook-form"

import {
  changeRoleSchema,
  type ChangeRoleDto,
} from "@/features/employees/dto/schema"

import { useEmployeeGradeOptions } from "./use-employee-grade-options"
import { useEmployeeMutation } from "./use-employee-mutation"
import type { EmployeeAccountTarget } from "../types/employee"

// Le formulaire de la fenêtre « Attribuer un grade » : un seul champ, le nouveau grade, validé par le
// schéma de la feature (`changeRoleSchema`). Il part vide : confirmer exige un choix. À l'envoi,
// `POST /employee/[id]/role`. Le toast part de la mutation ; la fenêtre ne se ferme qu'à la réussite
// (`onSuccess`), jamais sur un échec : le choix reste.
//  - `gradeOptions` : les grades que l'utilisateur peut donner (`assignable`), sans celui que
//    l'employé a déjà : l'attribuer ne changerait rien ;
//  - `isGradesReady` : les grades sont chargés.
export function useChangeEmployeeRoleForm({
  employee,
  onSuccess,
}: {
  employee: EmployeeAccountTarget
  onSuccess: () => void
}) {
  const { changeRole } = useEmployeeMutation()
  const { options, isReady: isGradesReady } = useEmployeeGradeOptions()
  const currentRoleId = employee.account?.role?.id
  const gradeOptions = useMemo(
    () => options.filter(({ value }) => value !== currentRoleId),
    [options, currentRoleId]
  )

  const form = useForm<ChangeRoleDto>({
    resolver: zodResolver(changeRoleSchema),
    defaultValues: { roleId: "" },
  })

  const submit = form.handleSubmit(({ roleId }) =>
    changeRole.mutate({ id: employee.id, roleId }, { onSuccess })
  )

  return {
    form,
    submit,
    gradeOptions,
    isGradesReady,
    isPending: changeRole.isPending,
  }
}
