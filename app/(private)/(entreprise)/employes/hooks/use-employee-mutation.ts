"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { EMPLOYEE } from "@/constants/employee"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import { createEmployeeApi } from "../services/employees.api"
import { EMPLOYEES } from "../services/employees.queries"

// Les actions d'écriture d'un employé. Chacune invalide les lectures qu'elle touche, et seulement
// celles-là, puis notifie par un toast. Pour l'instant : `create`.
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

  return { create }
}
