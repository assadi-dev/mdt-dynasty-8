"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { useForm, useWatch } from "react-hook-form"

import {
  suspendEmployeeFormSchema,
  type SuspendEmployeeForm,
  type SuspendEmployeeFormDto,
} from "@/features/employees/dto/schema"

import { toSuspendDefaults, toSuspendDto } from "../services/employees.utils"
import { useEmployeeMutation } from "./use-employee-mutation"
import type { EmployeeAccountTarget } from "../types/employee"

// Le formulaire de la fenêtre « Suspendre » : début, fin (ou durée indéterminée) et motif, validés
// par le schéma de la feature (`suspendEmployeeFormSchema`). À l'envoi, les jours saisis deviennent
// des instants (`toSuspendDto`) : un employé passe par `POST /employee/[id]/suspend`, plusieurs par
// `POST /employees/suspend` (même motif, mêmes dates). Le toast part de la mutation ; la fenêtre
// ne se ferme qu'à la réussite (`onSuccess`), jamais sur un échec : la saisie reste.
//  - `indefinite` : l'interrupteur « Durée indéterminée » grise la fin ; sa valeur reste en mémoire
//    (rien n'est vidé), mais `toSuspendDto` l'ignore et le schéma ne la réclame plus.
export function useSuspendEmployeesForm({
  employees,
  onSuccess,
}: {
  employees: EmployeeAccountTarget[]
  onSuccess: () => void
}) {
  const { suspend, suspendMany } = useEmployeeMutation()
  // Tiré une seule fois, à l'ouverture : « aujourd'hui » ne bouge pas pendant la saisie.
  const [defaultValues] = useState(() => toSuspendDefaults())

  const form = useForm<SuspendEmployeeFormDto, unknown, SuspendEmployeeForm>({
    resolver: zodResolver(suspendEmployeeFormSchema),
    defaultValues,
  })
  const indefinite = useWatch({ control: form.control, name: "indefinite" })

  const submit = form.handleSubmit((values) => {
    const dto = toSuspendDto(values)
    if (employees.length === 1) {
      suspend.mutate({ id: employees[0].id, dto }, { onSuccess })
    } else {
      suspendMany.mutate(
        { ids: employees.map((employee) => employee.id), dto },
        { onSuccess }
      )
    }
  })

  return {
    form,
    submit,
    indefinite,
    isPending: suspend.isPending || suspendMany.isPending,
  }
}
