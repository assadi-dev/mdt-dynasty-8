"use client"

import {
  useMutation,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query"

import { PROPERTY } from "@/constants/property"
import type { CreatePropertyDto } from "@/features/properties/dto/schema"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import {
  createPropertyApi,
  removePropertyApi,
  updatePropertyApi,
} from "../services/properties.api"
import { PROPERTIES } from "../services/properties.queries"
import type { UpdatePropertyInput } from "../types/property"

type Effects<TVariables> = {
  // Les lectures dont la mutation change les données : rechargées.
  invalidate: (variables: TVariables) => QueryKey[]
  // Les lectures dont la donnée n'existe plus : oubliées, sans rechargement (un 404 inutile).
  forget?: (variables: TVariables) => QueryKey[]
}

// Toutes les actions d'écriture d'un bien. Chacune invalide les lectures qu'elle touche, et
// seulement celles-là, puis notifie par un toast. La suppression de plusieurs biens (`removeMany`)
// viendra avec la liste et sa sélection.
export function usePropertyMutation() {
  const queryClient = useQueryClient()

  const afterMutation = <TVariables>(
    action: keyof typeof PROPERTY.error,
    { invalidate, forget }: Effects<TVariables>
  ) => ({
    onSuccess: (_data: unknown, variables: TVariables) => {
      forget?.(variables).forEach((queryKey) =>
        queryClient.removeQueries({ queryKey })
      )
      invalidate(variables).forEach((queryKey) =>
        queryClient.invalidateQueries({ queryKey })
      )
      toast.success({ title: PROPERTY.success[action] })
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

  return { create, update, remove }
}
