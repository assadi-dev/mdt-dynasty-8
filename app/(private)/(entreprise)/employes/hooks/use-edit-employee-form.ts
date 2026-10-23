"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { useForm } from "react-hook-form"

import {
  editEmployeeSchema,
  type EditEmployee,
  type EditEmployeeDto,
  type Employee,
} from "@/features/employees/dto/schema"

import {
  toEditEmployeeDefaults,
  toProfileChanges,
} from "../services/employees.utils"
import { useEmployeeMutation } from "./use-employee-mutation"

// Le formulaire « Modifier la fiche » : la fiche et le grade en une seule saisie, validés par le
// schéma de la feature (`editEmployeeSchema`, téléphone sans son préfixe). À l'envoi, seul ce qui a changé part : les champs de
// la fiche à `PATCH /employee/[id]`, le grade à `POST /employee/[id]/role` (`update` de
// `useEmployeeMutation` enchaîne les deux). Rien n'a changé : la fenêtre se ferme sans requête. Le
// toast part de la mutation ; la fenêtre ne se ferme qu'à la réussite (`onSuccess`).
export function useEditEmployeeForm({
  employee,
  onSuccess,
}: {
  employee: Employee
  onSuccess: () => void
}) {
  const { update } = useEmployeeMutation()
  // L'instantané de l'employé à l'ouverture : la liste peut se recharger pendant la saisie sans
  // écraser ce que l'utilisateur tape, et c'est par rapport à lui que « modifié » se juge.
  const [initial] = useState(() => toEditEmployeeDefaults(employee))

  const form = useForm<EditEmployeeDto, unknown, EditEmployee>({
    resolver: zodResolver(editEmployeeSchema),
    defaultValues: initial,
  })

  const submit = form.handleSubmit(({ roleId, ...profile }) => {
    const fields = toProfileChanges(profile, initial)
    const newRoleId = roleId && roleId !== initial.roleId ? roleId : undefined
    if (!fields && !newRoleId) return onSuccess()
    update.mutate({ id: employee.id, fields, roleId: newRoleId }, { onSuccess })
  })

  return { form, submit, isPending: update.isPending }
}
