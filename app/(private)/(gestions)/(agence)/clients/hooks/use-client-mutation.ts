"use client"

import {
  useMutation,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query"

import { CLIENT } from "@/constants/client"
import type {
  CreateClientDto,
  DeclareDeathManyClientsDto,
  ManyClientsResult,
} from "@/features/clients/dto/schema"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import {
  createClientApi,
  declareClientsDeathApi,
  removeClientApi,
  removeClientsApi,
  updateClientApi,
} from "../services/clients.api"
import { CLIENTS } from "../services/clients.queries"
import type { UpdateClientInput } from "../types/client"

type Effects<TVariables, TData> = {
  // Les lectures dont la mutation change les données : rechargées.
  invalidate: (variables: TVariables, data: TData) => QueryKey[]
  // Les lectures dont la donnée n'existe plus : oubliées, sans rechargement (un 404 inutile).
  forget?: (variables: TVariables, data: TData) => QueryKey[]
  // Remplace le toast de réussite (une suppression multiple peut n'avoir réussi qu'en partie).
  notify?: (data: TData, variables: TVariables) => void
}

// Les raisons d'échec d'une action multiple, sans doublon : « Client introuvable. » ne s'écrit
// qu'une fois pour dix clients.
const failureReasons = ({ fail }: ManyClientsResult) =>
  [...new Set(fail.map(({ reason }) => reason))].join(" ")

// Toutes les actions d'écriture d'un client. Chacune invalide les lectures qu'elle touche,
// et seulement celles-là, puis notifie par un toast.
export function useClientMutation() {
  const queryClient = useQueryClient()

  const afterMutation = <TVariables, TData = unknown>(
    action: keyof typeof CLIENT.error,
    { invalidate, forget, notify }: Effects<TVariables, TData>
  ) => ({
    onSuccess: (data: TData, variables: TVariables) => {
      forget?.(variables, data).forEach((queryKey) =>
        queryClient.removeQueries({ queryKey })
      )
      invalidate(variables, data).forEach((queryKey) =>
        queryClient.invalidateQueries({ queryKey })
      )
      if (notify) notify(data, variables)
      else toast.success({ title: CLIENT.success[action] })
    },
    onError: (error: Error) =>
      toast.error({
        title: CLIENT.error[action],
        description: userFacingMessage(error),
      }),
  })

  const create = useMutation({
    mutationFn: createClientApi,
    ...afterMutation<CreateClientDto>("create", {
      invalidate: () => [CLIENTS.collection],
    }),
  })

  const update = useMutation({
    mutationFn: updateClientApi,
    ...afterMutation<UpdateClientInput>("update", {
      invalidate: ({ id }) => [CLIENTS.collection, CLIENTS.detail(id)],
    }),
  })

  // Un client : l'API répond sans corps (204) ou lève (404).
  const remove = useMutation({
    mutationFn: removeClientApi,
    ...afterMutation<string>("delete", {
      invalidate: () => [CLIENTS.collection],
      forget: (id) => [CLIENTS.detail(id)],
    }),
  })

  // Plusieurs clients : l'API répond client par client. La liste se recharge toujours ; seules
  // les fiches réellement supprimées sont oubliées. Tout réussi : toast de réussite ; rien de
  // supprimé : toast d'erreur ; entre les deux : toast d'avertissement avec les raisons.
  const removeMany = useMutation({
    mutationFn: removeClientsApi,
    ...afterMutation<string[], ManyClientsResult>("deleteMany", {
      invalidate: () => [CLIENTS.collection],
      forget: (_ids, { success }) => success.map(CLIENTS.detail),
      notify: (result) => {
        if (result.fail.length === 0) {
          toast.success({ title: CLIENT.success.deleteMany })
        } else if (result.success.length === 0) {
          toast.error({
            title: CLIENT.error.deleteMany,
            description: failureReasons(result),
          })
        } else {
          toast.warning({
            title: CLIENT.partial.deleteMany,
            description: failureReasons(result),
          })
        }
      },
    }),
  })

  // Déclarer le décès de clients (ou le retirer) : l'API répond client par client. La liste se
  // recharge toujours, ainsi que les fiches des clients modifiés. Même toast que la suppression
  // multiple : tout réussi, rien de réussi (erreur avec les raisons), ou entre les deux.
  const declareDeath = useMutation({
    mutationFn: declareClientsDeathApi,
    ...afterMutation<DeclareDeathManyClientsDto, ManyClientsResult>(
      "declareDeath",
      {
        invalidate: (_input, { success }) => [
          CLIENTS.collection,
          ...success.map(CLIENTS.detail),
        ],
        notify: (result, { isDead }) => {
          if (result.fail.length === 0) {
            toast.success({
              title: isDead
                ? CLIENT.success.declareDeath
                : CLIENT.success.declareAlive,
            })
          } else if (result.success.length === 0) {
            toast.error({
              title: CLIENT.error.declareDeath,
              description: failureReasons(result),
            })
          } else {
            toast.warning({
              title: CLIENT.partial.declareDeath,
              description: failureReasons(result),
            })
          }
        },
      }
    ),
  })

  return { create, update, remove, removeMany, declareDeath }
}
