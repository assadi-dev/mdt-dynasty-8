"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { DECORATOR } from "@/constants/decorator"
import type {
  CreateDecoratorDto,
  DeleteManyDecoratorsResult,
  UpdateDecoratorDto,
  UpdateDecoratorPhotoDto,
} from "@/features/decorators/dto/schema"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import {
  createDecoratorApi,
  removeDecoratorApi,
  removeDecoratorsApi,
  updateDecoratorApi,
  updateDecoratorPhotoApi,
} from "../services/decorators.api"
import { DECORATORS } from "../services/decorators.queries"

// Les raisons d'échec d'une action multiple, sans doublon : « Décorateur introuvable. » ne s'écrit qu'une
// fois pour dix décorateurs.
const failureReasons = ({ fail }: DeleteManyDecoratorsResult) =>
  [...new Set(fail.map(({ reason }) => reason))].join(" ")

// Les actions d'écriture d'un décorateur. Chacune invalide les lectures qu'elle touche, et seulement
// celles-là, puis notifie par un toast : `create`, `update`, `updatePhoto`, `remove` et `removeMany`.
// La liste publique du catalogue n'a pas de clé ici : elle appartient à sa propre page.
export function useDecoratorMutation() {
  const queryClient = useQueryClient()

  // Un décorateur de plus : toutes les pages de la liste se rechargent (total compris). La photo, facultative,
  // se pose ensuite par `updatePhoto` : le formulaire enchaîne les deux et n'affiche que le toast de la fiche.
  const create = useMutation({
    mutationFn: (input: CreateDecoratorDto) => createDecoratorApi(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DECORATORS.collection })
      toast.success({ title: DECORATOR.success.create })
    },
    onError: (error: Error) =>
      toast.error({
        title: DECORATOR.error.create,
        description: userFacingMessage(error),
      }),
  })

  // Les champs de la fiche (sans la photo). La liste et la fiche ouverte se rechargent, même en cas
  // d'échec d'une étape suivante du formulaire : la fiche enregistrée ne doit pas rester périmée.
  const update = useMutation({
    mutationFn: ({ id, fields }: { id: string; fields: UpdateDecoratorDto }) =>
      updateDecoratorApi(id, fields),
    onSuccess: () => toast.success({ title: DECORATOR.success.update }),
    onError: (error: Error) =>
      toast.error({
        title: DECORATOR.error.update,
        description: userFacingMessage(error),
      }),
    onSettled: (_data, _error, { id }) => {
      queryClient.invalidateQueries({ queryKey: DECORATORS.collection })
      queryClient.invalidateQueries({ queryKey: DECORATORS.detail(id) })
    },
  })

  // Poser, changer ou retirer la photo (`photoId: null`) : la ligne (avatar) et la fiche se rechargent.
  const updatePhoto = useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateDecoratorPhotoDto }) =>
      updateDecoratorPhotoApi(id, dto),
    onSuccess: (_decorator, { id }) => {
      queryClient.invalidateQueries({ queryKey: DECORATORS.collection })
      queryClient.invalidateQueries({ queryKey: DECORATORS.detail(id) })
      toast.success({ title: DECORATOR.success.updatePhoto })
    },
    onError: (error: Error) =>
      toast.error({
        title: DECORATOR.error.updatePhoto,
        description: userFacingMessage(error),
      }),
  })

  // Un décorateur : l'API répond sans corps (204) ou lève. La fiche supprimée est oubliée (la recharger
  // répondrait 404), la liste se recharge.
  const remove = useMutation({
    mutationFn: (id: string) => removeDecoratorApi(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: DECORATORS.detail(id) })
      queryClient.invalidateQueries({ queryKey: DECORATORS.collection })
      toast.success({ title: DECORATOR.success.delete })
    },
    onError: (error: Error) =>
      toast.error({
        title: DECORATOR.error.delete,
        description: userFacingMessage(error),
      }),
  })

  // Plusieurs décorateurs : l'API répond décorateur par décorateur. La liste se recharge toujours, même en
  // échec partiel ; seules les fiches réellement supprimées sont oubliées. Tout réussi : toast de réussite ;
  // rien de supprimé : toast d'erreur avec les raisons ; entre les deux : avertissement.
  const removeMany = useMutation({
    mutationFn: (ids: string[]) => removeDecoratorsApi(ids),
    onSuccess: (result) => {
      result.success.forEach((id) =>
        queryClient.removeQueries({ queryKey: DECORATORS.detail(id) })
      )
      queryClient.invalidateQueries({ queryKey: DECORATORS.collection })
      if (result.fail.length === 0) {
        toast.success({ title: DECORATOR.success.deleteMany })
      } else if (result.success.length === 0) {
        toast.error({
          title: DECORATOR.error.deleteMany,
          description: failureReasons(result),
        })
      } else {
        toast.warning({
          title: DECORATOR.partial.deleteMany,
          description: failureReasons(result),
        })
      }
    },
    onError: (error: Error) =>
      toast.error({
        title: DECORATOR.error.deleteMany,
        description: userFacingMessage(error),
      }),
  })

  return { create, update, updatePhoto, remove, removeMany }
}
