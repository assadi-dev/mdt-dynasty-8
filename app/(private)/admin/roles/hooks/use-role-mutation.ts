"use client"

import {
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"

import { EMPLOYEES } from "@/app/(private)/dashboard/(entreprise)/employees/services/employees.queries"
import { TEAM_MEMBERS } from "@/app/(private)/dashboard/(entreprise)/trombinoscope/services/team-members.queries"
import { ROLE } from "@/constants/role"
import type { CreateRoleDto, UpdateRoleDto } from "@/features/roles/dto/schema"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import {
  createRoleApi,
  removeRoleApi,
  updateRoleApi,
} from "../services/roles.api"
import { ROLES } from "../services/roles.queries"

// Les rôles se lisent aussi ailleurs : les choix de grade de la page Employés, et le grade affiché
// sur le trombinoscope. Un rôle créé, renommé ou supprimé doit s'y retrouver sans attendre `staleTime`.
const invalidateGrades = (queryClient: QueryClient) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: EMPLOYEES.grades }),
    queryClient.invalidateQueries({ queryKey: TEAM_MEMBERS.collection }),
  ])

// Les actions d'écriture d'un rôle : `create`, `update` et `remove`. Chacune invalide les lectures
// qu'elle touche, et seulement celles-là, puis notifie par un toast. Pas de `removeMany` : on ne
// supprime les rôles qu'un par un (la suppression réaffecte des membres).
export function useRoleMutation() {
  const queryClient = useQueryClient()

  // Un rôle de plus, et les rôles plus bas descendent d'un rang : toute la liste se recharge.
  const create = useMutation({
    mutationFn: (dto: CreateRoleDto) => createRoleApi(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ROLES.collection })
      invalidateGrades(queryClient)
      toast.success({ title: ROLE.success.create })
    },
    onError: (error: Error) =>
      toast.error({
        title: ROLE.error.create,
        description: userFacingMessage(error),
      }),
  })

  // Le nom et/ou la liste des actions. La liste se recharge aussi en cas d'échec : un rôle modifié
  // entre-temps par un collègue ne doit pas rester affiché dans son ancien état.
  const update = useMutation({
    mutationFn: ({ id, ...dto }: UpdateRoleDto & { id: string }) =>
      updateRoleApi(id, dto),
    onSuccess: () => {
      invalidateGrades(queryClient)
      toast.success({ title: ROLE.success.update })
    },
    onError: (error: Error) =>
      toast.error({
        title: ROLE.error.update,
        description: userFacingMessage(error),
      }),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ROLES.collection }),
  })

  // Un rôle supprimé : ses membres sont passés à `reassignToId`, donc la page Employés change aussi.
  // Les membres du rôle supprimé sont oubliés (recharger répondrait 404).
  const remove = useMutation({
    mutationFn: ({ id, reassignToId }: { id: string; reassignToId?: string }) =>
      removeRoleApi(id, { reassignToId }),
    onSuccess: (_data, { id }) => {
      queryClient.removeQueries({ queryKey: ROLES.members(id) })
      queryClient.invalidateQueries({ queryKey: ROLES.collection })
      queryClient.invalidateQueries({ queryKey: EMPLOYEES.collection })
      invalidateGrades(queryClient)
      toast.success({ title: ROLE.success.delete })
    },
    onError: (error: Error) =>
      toast.error({
        title: ROLE.error.delete,
        description: userFacingMessage(error),
      }),
  })

  return { create, update, remove }
}
