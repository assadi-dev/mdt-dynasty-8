"use client"

import {
  useMutation,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query"

import { PROPERTY } from "@/constants/property"
import type {
  CreatePropertyDto,
  ManyPropertiesResult,
  SetAvailableManyPropertiesDto,
  SetOnlineManyPropertiesDto,
} from "@/features/properties/dto/schema"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import {
  createPropertyApi,
  removePropertiesApi,
  removePropertyApi,
  setPropertiesAvailableApi,
  setPropertiesOnlineApi,
  updatePropertyApi,
} from "../services/properties.api"
import { PROPERTIES } from "../services/properties.queries"
import { replaceCachedProperty } from "../services/properties.utils"
import type {
  TogglePropertyInput,
  UpdatePropertyInput,
} from "../types/property"

type Effects<TVariables, TData> = {
  // Les lectures dont la mutation change les données : rechargées.
  invalidate: (variables: TVariables, data: TData) => QueryKey[]
  // Les lectures dont la donnée n'existe plus : oubliées, sans rechargement (un 404 inutile).
  forget?: (variables: TVariables, data: TData) => QueryKey[]
  // Remplace le toast de réussite (une suppression multiple peut n'avoir réussi qu'en partie).
  notify?: (data: TData, variables: TVariables) => void
}

// Les raisons d'échec d'une action multiple, sans doublon : « Bien introuvable. » ne s'écrit qu'une fois pour
// dix biens.
const failureReasons = ({ fail }: ManyPropertiesResult) =>
  [...new Set(fail.map(({ reason }) => reason))].join(" ")

// Le toast d'un interrupteur : la nouvelle valeur posée (« Bien mis en ligne. »).
const toggleSuccess = (input: TogglePropertyInput) =>
  "isOnline" in input
    ? PROPERTY.toggle.online[input.isOnline ? "on" : "off"].success
    : PROPERTY.toggle.available[input.isAvailable ? "on" : "off"].success

// Toutes les actions d'écriture d'un bien. Chacune invalide les lectures qu'elle touche, et
// seulement celles-là, puis notifie par un toast.
export function usePropertyMutation() {
  const queryClient = useQueryClient()

  const afterMutation = <TVariables, TData = unknown>(
    action: keyof typeof PROPERTY.error,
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
      else toast.success({ title: PROPERTY.success[action] })
    },
    onError: (error: Error) =>
      toast.error({
        title: PROPERTY.error[action],
        description: userFacingMessage(error),
      }),
  })

  const create = useMutation({
    mutationFn: createPropertyApi,
    ...afterMutation<CreatePropertyDto>("create", {
      invalidate: () => [PROPERTIES.collection],
    }),
  })

  const update = useMutation({
    mutationFn: updatePropertyApi,
    ...afterMutation<UpdatePropertyInput>("update", {
      invalidate: ({ id }) => [PROPERTIES.collection, PROPERTIES.detail(id)],
    }),
  })

  // Un bien : l'API répond sans corps (204) ou lève (404).
  const remove = useMutation({
    mutationFn: removePropertyApi,
    ...afterMutation<string>("delete", {
      invalidate: () => [PROPERTIES.collection],
      forget: (id) => [PROPERTIES.detail(id)],
    }),
  })

  // Plusieurs biens : l'API répond bien par bien. La liste se recharge toujours ; seules les fiches
  // réellement supprimées sont oubliées. Tout réussi : toast de réussite ; rien de supprimé : toast d'erreur ;
  // entre les deux : toast d'avertissement avec les raisons.
  const removeMany = useMutation({
    mutationFn: removePropertiesApi,
    ...afterMutation<string[], ManyPropertiesResult>("deleteMany", {
      invalidate: () => [PROPERTIES.collection],
      forget: (_ids, { success }) => success.map(PROPERTIES.detail),
      notify: (result) => {
        if (result.fail.length === 0) {
          toast.success({ title: PROPERTY.success.deleteMany })
        } else if (result.success.length === 0) {
          toast.error({
            title: PROPERTY.error.deleteMany,
            description: failureReasons(result),
          })
        } else {
          toast.warning({
            title: PROPERTY.partial.deleteMany,
            description: failureReasons(result),
          })
        }
      },
    }),
  })

  // Les interrupteurs « Disponible » et « En ligne » de la liste : une modification d'un seul champ. Le bien
  // rendu remplace celui des pages en cache avant leur rechargement, pour que l'interrupteur ne rebascule pas
  // le temps de la requête. Un refus (409 : pas de photo pour mettre en ligne) laisse la valeur d'avant ;
  // le toast dit pourquoi.
  const toggle = useMutation({
    mutationFn: (input: TogglePropertyInput) => updatePropertyApi(input),
    onSuccess: (property, input) => {
      queryClient.setQueriesData({ queryKey: PROPERTIES.collection }, (data) =>
        replaceCachedProperty(data, property)
      )
      void queryClient.invalidateQueries({ queryKey: PROPERTIES.collection })
      void queryClient.invalidateQueries({
        queryKey: PROPERTIES.detail(input.id),
      })
      toast.success({ title: toggleSuccess(input) })
    },
    onError: (error: Error) =>
      toast.error({
        title: PROPERTY.error.update,
        description: userFacingMessage(error),
      }),
  })

  // Le toast d'une action groupée : tout réussi, rien de réussi (erreur avec les raisons), ou entre les deux
  // (avertissement avec les raisons).
  const notifyMany = (result: ManyPropertiesResult, success: string) => {
    if (result.fail.length === 0) {
      toast.success({ title: success })
    } else if (result.success.length === 0) {
      toast.error({
        title: PROPERTY.error.updateMany,
        description: failureReasons(result),
      })
    } else {
      toast.warning({
        title: PROPERTY.partial.updateMany,
        description: failureReasons(result),
      })
    }
  }

  // « Rendre disponible » / « Rendre indisponible » sur plusieurs biens : l'API répond bien par bien. La liste se
  // recharge toujours, ainsi que les fiches des biens modifiés.
  const setAvailableMany = useMutation({
    mutationFn: setPropertiesAvailableApi,
    ...afterMutation<SetAvailableManyPropertiesDto, ManyPropertiesResult>(
      "updateMany",
      {
        invalidate: (_input, { success }) => [
          PROPERTIES.collection,
          ...success.map(PROPERTIES.detail),
        ],
        notify: (result, { isAvailable }) =>
          notifyMany(
            result,
            PROPERTY.bulk.success[isAvailable ? "available" : "unavailable"]
          ),
      }
    ),
  })

  // « Rendre visible » (mise en ligne) / « Masquer » sur plusieurs biens : un bien sans photo ne se met pas en
  // ligne, l'API le refuse seul et sa raison s'affiche.
  const setOnlineMany = useMutation({
    mutationFn: setPropertiesOnlineApi,
    ...afterMutation<SetOnlineManyPropertiesDto, ManyPropertiesResult>(
      "updateMany",
      {
        invalidate: (_input, { success }) => [
          PROPERTIES.collection,
          ...success.map(PROPERTIES.detail),
        ],
        notify: (result, { isOnline }) =>
          notifyMany(
            result,
            PROPERTY.bulk.success[isOnline ? "online" : "offline"]
          ),
      }
    ),
  })

  return {
    create,
    update,
    remove,
    removeMany,
    toggle,
    setAvailableMany,
    setOnlineMany,
  }
}
