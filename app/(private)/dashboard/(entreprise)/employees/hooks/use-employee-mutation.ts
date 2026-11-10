"use client"

import {
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"

import { EMPLOYEE } from "@/constants/employee"
import type {
  ManyEmployeesResult,
  SuspendEmployeeDto,
  UpdateEmployeeDto,
} from "@/features/employees/dto/schema"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import {
  changeEmployeeRoleApi,
  changeEmployeesRoleApi,
  createEmployeeApi,
  liftEmployeeApi,
  liftEmployeesApi,
  removeEmployeeApi,
  removeEmployeesApi,
  setEmployeesZonesApi,
  suspendEmployeeApi,
  suspendEmployeesApi,
  updateEmployeeApi,
} from "../services/employees.api"
import { EMPLOYEES } from "../services/employees.queries"
import { ACCOUNTS } from "@/app/(private)/admin/accounts/services/accounts.queries"
import { TEAM_MEMBERS } from "../../trombinoscope/services/team-members.queries"

// Les raisons d'échec d'une action multiple, sans doublon : « Employé introuvable. » ne s'écrit
// qu'une fois pour dix employés.
const failureReasons = ({ fail }: ManyEmployeesResult) =>
  [...new Set(fail.map(({ reason }) => reason))].join(" ")

// Le trombinoscope montre les fiches et les grades : ce que change une création, une modification
// ou une suppression d'employé (pas une suspension) doit s'y retrouver sans attendre `staleTime`.
const invalidateTeam = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({ queryKey: TEAM_MEMBERS.collection })

// La page Comptes montre le nom, le rôle et l'état de suspension du compte de chaque fiche : toute
// écriture d'un employé peut la changer.
const invalidateAccounts = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({ queryKey: ACCOUNTS.collection })

// Les actions d'écriture d'un employé. Chacune invalide les lectures qu'elle touche, et seulement
// celles-là, puis notifie par un toast : `create`, `update`, `changeRole`, `changeRoleMany`, `assignZone`, `assignZoneMany`, `remove`, `removeMany`,
// `suspend`, `suspendMany`, `lift` et `liftMany`.
export function useEmployeeMutation() {
  const queryClient = useQueryClient()

  // Un employé de plus : toutes les pages de la liste se rechargent (total compris).
  const create = useMutation({
    mutationFn: createEmployeeApi,
    onSuccess: ({ employee }) => {
      queryClient.invalidateQueries({ queryKey: EMPLOYEES.collection })
      invalidateAccounts(queryClient)
      invalidateTeam(queryClient)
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
      invalidateAccounts(queryClient)
      queryClient.invalidateQueries({ queryKey: EMPLOYEES.detail(id) })
      invalidateTeam(queryClient)
    },
  })

  // Le grade seul (fenêtre « Attribuer un grade ») : la liste, la fiche et le trombinoscope, qui
  // montrent le grade, se rechargent. Un refus (rang, dernier Admin, son propre compte) n'a rien
  // changé : rien à recharger.
  const changeRole = useMutation({
    mutationFn: ({ id, roleId }: { id: string; roleId: string }) =>
      changeEmployeeRoleApi(id, { roleId }),
    onSuccess: (_employee, { id }) => {
      queryClient.invalidateQueries({ queryKey: EMPLOYEES.collection })
      invalidateAccounts(queryClient)
      queryClient.invalidateQueries({ queryKey: EMPLOYEES.detail(id) })
      invalidateTeam(queryClient)
      toast.success({ title: EMPLOYEE.success.changeRole })
    },
    onError: (error: Error) =>
      toast.error({
        title: EMPLOYEE.error.changeRole,
        description: userFacingMessage(error),
      }),
  })

  // Un même grade pour plusieurs employés : l'API répond employé par employé. La liste, les fiches
  // changées et le trombinoscope se rechargent, même en échec partiel. Mêmes toasts que `removeMany`.
  const changeRoleMany = useMutation({
    mutationFn: ({ ids, roleId }: { ids: string[]; roleId: string }) =>
      changeEmployeesRoleApi(ids, roleId),
    onSuccess: (result) => {
      result.success.forEach((id) =>
        queryClient.invalidateQueries({ queryKey: EMPLOYEES.detail(id) })
      )
      queryClient.invalidateQueries({ queryKey: EMPLOYEES.collection })
      invalidateAccounts(queryClient)
      invalidateTeam(queryClient)
      if (result.fail.length === 0) {
        toast.success({ title: EMPLOYEE.success.changeRoleMany })
      } else if (result.success.length === 0) {
        toast.error({
          title: EMPLOYEE.error.changeRoleMany,
          description: failureReasons(result),
        })
      } else {
        toast.warning({
          title: EMPLOYEE.partial.changeRoleMany,
          description: failureReasons(result),
        })
      }
    },
    onError: (error: Error) =>
      toast.error({
        title: EMPLOYEE.error.changeRoleMany,
        description: userFacingMessage(error),
      }),
  })

  // L'affectation d'un employé (une liste vide : aucune) : la route de la modification, un seul champ. La liste et la fiche
  // se rechargent (colonne « Zone » et panneau de détail).
  const assignZone = useMutation({
    mutationFn: ({ id, zoneIds }: { id: string; zoneIds: string[] }) =>
      updateEmployeeApi(id, { zoneIds }),
    onSuccess: (_employee, { id, zoneIds }) => {
      queryClient.invalidateQueries({ queryKey: EMPLOYEES.collection })
      queryClient.invalidateQueries({ queryKey: EMPLOYEES.detail(id) })
      toast.success({
        title:
          zoneIds.length > 0
            ? EMPLOYEE.success.assignZone
            : EMPLOYEE.success.removeZone,
      })
    },
    onError: (error: Error) =>
      toast.error({
        title: EMPLOYEE.error.assignZone,
        description: userFacingMessage(error),
      }),
  })

  // Les mêmes zones pour plusieurs employés : l'API répond employé par employé. La liste et les fiches modifiées se
  // rechargent, même en échec partiel. Mêmes toasts que `removeMany`.
  const assignZoneMany = useMutation({
    mutationFn: ({ ids, zoneIds }: { ids: string[]; zoneIds: string[] }) =>
      setEmployeesZonesApi(ids, zoneIds),
    onSuccess: (result, { zoneIds }) => {
      result.success.forEach((id) =>
        queryClient.invalidateQueries({ queryKey: EMPLOYEES.detail(id) })
      )
      queryClient.invalidateQueries({ queryKey: EMPLOYEES.collection })
      if (result.fail.length === 0) {
        toast.success({
          title:
            zoneIds.length > 0
              ? EMPLOYEE.success.assignZoneMany
              : EMPLOYEE.success.removeZoneMany,
        })
      } else if (result.success.length === 0) {
        toast.error({
          title: EMPLOYEE.error.assignZoneMany,
          description: failureReasons(result),
        })
      } else {
        toast.warning({
          title: EMPLOYEE.partial.assignZoneMany,
          description: failureReasons(result),
        })
      }
    },
    onError: (error: Error) =>
      toast.error({
        title: EMPLOYEE.error.assignZoneMany,
        description: userFacingMessage(error),
      }),
  })

  // Un employé : l'API répond sans corps (204) ou lève. La fiche supprimée est oubliée (la
  // recharger répondrait 404), la liste se recharge.
  const remove = useMutation({
    mutationFn: (id: string) => removeEmployeeApi(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: EMPLOYEES.detail(id) })
      queryClient.invalidateQueries({ queryKey: EMPLOYEES.collection })
      invalidateAccounts(queryClient)
      invalidateTeam(queryClient)
      toast.success({ title: EMPLOYEE.success.delete })
    },
    onError: (error: Error) =>
      toast.error({
        title: EMPLOYEE.error.delete,
        description: userFacingMessage(error),
      }),
  })

  // Plusieurs employés : l'API répond employé par employé. La liste se recharge toujours, même en
  // échec partiel ; seules les fiches réellement supprimées sont oubliées. Tout réussi : toast de
  // réussite ; rien de supprimé : toast d'erreur avec les raisons ; entre les deux : avertissement.
  const removeMany = useMutation({
    mutationFn: (ids: string[]) => removeEmployeesApi(ids),
    onSuccess: (result) => {
      result.success.forEach((id) =>
        queryClient.removeQueries({ queryKey: EMPLOYEES.detail(id) })
      )
      queryClient.invalidateQueries({ queryKey: EMPLOYEES.collection })
      invalidateAccounts(queryClient)
      invalidateTeam(queryClient)
      if (result.fail.length === 0) {
        toast.success({ title: EMPLOYEE.success.deleteMany })
      } else if (result.success.length === 0) {
        toast.error({
          title: EMPLOYEE.error.deleteMany,
          description: failureReasons(result),
        })
      } else {
        toast.warning({
          title: EMPLOYEE.partial.deleteMany,
          description: failureReasons(result),
        })
      }
    },
    onError: (error: Error) =>
      toast.error({
        title: EMPLOYEE.error.deleteMany,
        description: userFacingMessage(error),
      }),
  })

  // Un employé suspendu : sa ligne (statut du compte) et sa fiche se rechargent.
  const suspend = useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: SuspendEmployeeDto }) =>
      suspendEmployeeApi(id, dto),
    onSuccess: (_employee, { id }) => {
      queryClient.invalidateQueries({ queryKey: EMPLOYEES.collection })
      invalidateAccounts(queryClient)
      queryClient.invalidateQueries({ queryKey: EMPLOYEES.detail(id) })
      toast.success({ title: EMPLOYEE.success.suspend })
    },
    onError: (error: Error) =>
      toast.error({
        title: EMPLOYEE.error.suspend,
        description: userFacingMessage(error),
      }),
  })

  // Plusieurs employés : l'API répond employé par employé. La liste se recharge toujours, même en
  // échec partiel ; seules les fiches réellement suspendues sont rechargées. Mêmes toasts que
  // `removeMany`.
  const suspendMany = useMutation({
    mutationFn: ({ ids, dto }: { ids: string[]; dto: SuspendEmployeeDto }) =>
      suspendEmployeesApi(ids, dto),
    onSuccess: (result) => {
      result.success.forEach((id) =>
        queryClient.invalidateQueries({ queryKey: EMPLOYEES.detail(id) })
      )
      queryClient.invalidateQueries({ queryKey: EMPLOYEES.collection })
      invalidateAccounts(queryClient)
      if (result.fail.length === 0) {
        toast.success({ title: EMPLOYEE.success.suspendMany })
      } else if (result.success.length === 0) {
        toast.error({
          title: EMPLOYEE.error.suspendMany,
          description: failureReasons(result),
        })
      } else {
        toast.warning({
          title: EMPLOYEE.partial.suspendMany,
          description: failureReasons(result),
        })
      }
    },
    onError: (error: Error) =>
      toast.error({
        title: EMPLOYEE.error.suspendMany,
        description: userFacingMessage(error),
      }),
  })

  // La suspension levée : la ligne (statut du compte) et la fiche se rechargent, comme `suspend`.
  const lift = useMutation({
    mutationFn: (id: string) => liftEmployeeApi(id),
    onSuccess: (_employee, id) => {
      queryClient.invalidateQueries({ queryKey: EMPLOYEES.collection })
      invalidateAccounts(queryClient)
      queryClient.invalidateQueries({ queryKey: EMPLOYEES.detail(id) })
      toast.success({ title: EMPLOYEE.success.lift })
    },
    onError: (error: Error) =>
      toast.error({
        title: EMPLOYEE.error.lift,
        description: userFacingMessage(error),
      }),
  })

  // Plusieurs employés : l'API répond employé par employé. Mêmes règles et mêmes toasts que
  // `suspendMany` : la liste se recharge toujours, seules les fiches rouvertes sont rechargées.
  const liftMany = useMutation({
    mutationFn: (ids: string[]) => liftEmployeesApi(ids),
    onSuccess: (result) => {
      result.success.forEach((id) =>
        queryClient.invalidateQueries({ queryKey: EMPLOYEES.detail(id) })
      )
      queryClient.invalidateQueries({ queryKey: EMPLOYEES.collection })
      invalidateAccounts(queryClient)
      if (result.fail.length === 0) {
        toast.success({ title: EMPLOYEE.success.liftMany })
      } else if (result.success.length === 0) {
        toast.error({
          title: EMPLOYEE.error.liftMany,
          description: failureReasons(result),
        })
      } else {
        toast.warning({
          title: EMPLOYEE.partial.liftMany,
          description: failureReasons(result),
        })
      }
    },
    onError: (error: Error) =>
      toast.error({
        title: EMPLOYEE.error.liftMany,
        description: userFacingMessage(error),
      }),
  })

  return {
    create,
    update,
    changeRole,
    changeRoleMany,
    assignZone,
    assignZoneMany,
    remove,
    removeMany,
    suspend,
    suspendMany,
    lift,
    liftMany,
  }
}
