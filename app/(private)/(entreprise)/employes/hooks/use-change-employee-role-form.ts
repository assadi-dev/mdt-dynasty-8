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

// Le formulaire de la fenêtre « Attribuer un grade », pour un employé (action de ligne) comme pour
// plusieurs (sélection) : un seul champ, le nouveau grade, validé par le schéma de la feature
// (`changeRoleSchema`). Il part vide : confirmer exige un choix. À l'envoi, un employé passe par
// `POST /employee/[id]/role`, plusieurs par `POST /employees/role` (le même grade pour tous). Le toast
// part de la mutation ; la fenêtre ne se ferme qu'à la réussite (`onSuccess`), jamais sur un échec.
//  - `gradeOptions` : les grades que l'utilisateur peut donner (`assignable`) ; pour un seul employé,
//    sans celui qu'il a déjà : l'attribuer ne changerait rien ;
//  - `isGradesReady` : les grades sont chargés.
export function useChangeEmployeeRoleForm({
  employees,
  onSuccess,
}: {
  employees: EmployeeAccountTarget[]
  onSuccess: () => void
}) {
  const { changeRole, changeRoleMany } = useEmployeeMutation()
  const { options, isReady: isGradesReady } = useEmployeeGradeOptions()
  const currentRoleId =
    employees.length === 1 ? employees[0].account?.role?.id : undefined
  const gradeOptions = useMemo(
    () => options.filter(({ value }) => value !== currentRoleId),
    [options, currentRoleId]
  )

  const form = useForm<ChangeRoleDto>({
    resolver: zodResolver(changeRoleSchema),
    defaultValues: { roleId: "" },
  })

  const submit = form.handleSubmit(({ roleId }) => {
    if (employees.length === 1) {
      changeRole.mutate({ id: employees[0].id, roleId }, { onSuccess })
    } else {
      changeRoleMany.mutate(
        { ids: employees.map((employee) => employee.id), roleId },
        { onSuccess }
      )
    }
  })

  return {
    form,
    submit,
    gradeOptions,
    isGradesReady,
    isPending: changeRole.isPending || changeRoleMany.isPending,
  }
}
