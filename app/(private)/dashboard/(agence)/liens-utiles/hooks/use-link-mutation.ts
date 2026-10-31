"use client"

import {
  useMutation,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query"

import { LINK } from "@/constants/link"
import type {
  CreateLinkDto,
  DeleteManyLinksResult,
} from "@/features/links/dto/schema"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import {
  createLinkApi,
  removeLinkApi,
  removeLinksApi,
  updateLinkApi,
} from "../services/links.api"
import { LINKS } from "../services/links.queries"
import type { UpdateLinkInput } from "../types/link"

type Effects<TVariables, TData> = {
  // Les lectures dont la mutation change les données : rechargées.
  invalidate: (variables: TVariables, data: TData) => QueryKey[]
  // Les lectures dont la donnée n'existe plus : oubliées, sans rechargement (un 404 inutile).
  forget?: (variables: TVariables, data: TData) => QueryKey[]
  // Remplace le toast de réussite (une suppression multiple peut n'avoir réussi qu'en partie).
  notify?: (data: TData) => void
}

// Les raisons d'échec d'une action multiple, sans doublon : « Lien introuvable. » ne s'écrit qu'une
// fois pour dix liens.
const failureReasons = ({ fail }: DeleteManyLinksResult) =>
  [...new Set(fail.map(({ reason }) => reason))].join(" ")

// Toutes les actions d'écriture d'un lien. Chacune invalide les lectures qu'elle touche, et
// seulement celles-là, puis notifie par un toast.
export function useLinkMutation() {
  const queryClient = useQueryClient()

  const afterMutation = <TVariables, TData = unknown>(
    action: keyof typeof LINK.error,
    { invalidate, forget, notify }: Effects<TVariables, TData>
  ) => ({
    onSuccess: (data: TData, variables: TVariables) => {
      forget?.(variables, data).forEach((queryKey) =>
        queryClient.removeQueries({ queryKey })
      )
      invalidate(variables, data).forEach((queryKey) =>
        queryClient.invalidateQueries({ queryKey })
      )
      if (notify) notify(data)
      else toast.success({ title: LINK.success[action] })
    },
    onError: (error: Error) =>
      toast.error({
        title: LINK.error[action],
        description: userFacingMessage(error),
      }),
  })

  const create = useMutation({
    mutationFn: createLinkApi,
    ...afterMutation<CreateLinkDto>("create", {
      invalidate: () => [LINKS.collection],
    }),
  })

  // L'adresse a pu changer : le statut d'affichage se revérifie avec la fiche.
  const update = useMutation({
    mutationFn: updateLinkApi,
    ...afterMutation<UpdateLinkInput>("update", {
      invalidate: ({ id }) => [
        LINKS.collection,
        LINKS.detail(id),
        LINKS.frame(id),
      ],
    }),
  })

  // Un lien : l'API répond sans corps (204) ou lève (404).
  const remove = useMutation({
    mutationFn: removeLinkApi,
    ...afterMutation<string>("delete", {
      invalidate: () => [LINKS.collection],
      forget: (id) => [LINKS.detail(id), LINKS.frame(id)],
    }),
  })

  // Plusieurs liens : l'API répond lien par lien. La liste se recharge toujours ; seules les fiches
  // réellement supprimées sont oubliées. Tout réussi : toast de réussite ; rien de supprimé : toast
  // d'erreur avec les raisons ; entre les deux : toast d'avertissement.
  const removeMany = useMutation({
    mutationFn: removeLinksApi,
    ...afterMutation<string[], DeleteManyLinksResult>("deleteMany", {
      invalidate: () => [LINKS.collection],
      forget: (_ids, { success }) =>
        success.flatMap((id) => [LINKS.detail(id), LINKS.frame(id)]),
      notify: (result) => {
        if (result.fail.length === 0) {
          toast.success({ title: LINK.success.deleteMany })
        } else if (result.success.length === 0) {
          toast.error({
            title: LINK.error.deleteMany,
            description: failureReasons(result),
          })
        } else {
          toast.warning({
            title: LINK.partial.deleteMany,
            description: failureReasons(result),
          })
        }
      },
    }),
  })

  return { create, update, remove, removeMany }
}
