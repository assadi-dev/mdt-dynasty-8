"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { EMPLOYEE } from "@/constants/employee"
import type { UpdateEmployeeDto } from "@/features/employees/dto/schema"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import {
  changeEmployeeRoleApi,
  createEmployeeApi,
  updateEmployeeApi,
} from "../services/employees.api"
import { EMPLOYEES } from "../services/employees.queries"

// Les actions d'écriture d'un employé. Chacune invalide les lectures qu'elle touche, et seulement
// celles-là, puis notifie par un toast. Pour l'instant : `create` et `update`.
export function useEmployeeMutation() {
  const queryClient = useQueryClient()

  // Un employé de plus : toutes les pages de la liste se rechargent (total compris).
  const create = useMutation({
    mutationFn: createEmployeeApi,
    onSuccess: ({ employee }) => {
      queryClient.invalidateQueries({ queryKey: EMPLOYEES.collection })
      toast.success({
        title: EMPLOYEE.success.create,
        description: employee.account
          ? `${EMPLOYEE.form.email} : ${employee.account.email}`
          : undefined,
      })
    },
    onError: (error: Error) =>
      toast.error({
        title: EMPLOYEE.error.create,
        description: userFacingMessage(error),
      }),
  })

  // La fiche et/ou le grade d'un employé : deux routes (deux droits), un seul toast. La fiche part
  // d'abord ; si le grade échoue ensuite, la fiche est déjà enregistrée, d'où l'invalidation aussi
  // en cas d'échec (`onSettled`) : la liste ne doit pas montrer l'ancienne fiche.
  const update = useMutation({
    mutationFn: async ({
      id,
      fields,
      roleId,
    }: {
      id: string
      // Les champs de la fiche modifiés ; absent : seul le grade change.
      fields?: UpdateEmployeeDto
      // Le nouveau grade ; absent : il ne change pas.
      roleId?: string
    }) => {
      const updated = fields ? await updateEmployeeApi(id, fields) : null
      return roleId ? changeEmployeeRoleApi(id, { roleId }) : updated
    },
    onSuccess: () => toast.success({ title: EMPLOYEE.success.update }),
    onError: (error: Error) =>
      toast.error({
        title: EMPLOYEE.error.update,
        description: userFacingMessage(error),
      }),
    onSettled: (_data, _error, { id }) => {
      queryClient.invalidateQueries({ queryKey: EMPLOYEES.collection })
      queryClient.invalidateQueries({ queryKey: EMPLOYEES.detail(id) })
    },
  })

  return { create, update }
}
