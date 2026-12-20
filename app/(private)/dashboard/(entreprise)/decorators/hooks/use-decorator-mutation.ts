"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { DECORATOR } from "@/constants/decorator"
import { BadRequest } from "@/core/http/http-errors"
import type {
  CreateDecoratorDto,
  DeleteManyDecoratorsResult,
  UpdateDecoratorDto,
} from "@/features/decorators/dto/schema"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import {
  createDecoratorApi,
  removeDecoratorApi,
  removeDecoratorsApi,
  replaceDecoratorWorksApi,
  updateDecoratorApi,
  updateDecoratorPhotoApi,
  uploadDecoratorPhotoApi,
  uploadDecoratorWorksApi,
  type LocalWork,
} from "../services/decorators.api"
import { DECORATORS } from "../services/decorators.queries"

// Les raisons d'échec d'une action multiple, sans doublon : « Décorateur introuvable. » ne s'écrit qu'une
// fois pour dix décorateurs.
const failureReasons = ({ fail }: DeleteManyDecoratorsResult) =>
  [...new Set(fail.map(({ reason }) => reason))].join(" ")

// Pose la photo d'un décorateur (`File`, déjà recadrée) ou la retire (`null`) : le fichier part d'abord vers le
// stockage, puis le média créé est rattaché au décorateur (`PATCH /decorator/[id]/photo`).
async function savePhoto(id: string, photo: File | null) {
  const photoId = photo ? (await uploadDecoratorPhotoApi(photo)).id : null
  return updateDecoratorPhotoApi(id, { photoId })
}

// Les actions d'écriture d'un décorateur. Chacune invalide les lectures qu'elle touche, et seulement
// celles-là, puis notifie par un toast : `create`, `update`, `updatePhoto`, `updateWorks`, `remove` et `removeMany`.
// La liste publique du catalogue n'a pas de clé ici : elle appartient à sa propre page.
export function useDecoratorMutation() {
  const queryClient = useQueryClient()

  // Un décorateur de plus : toutes les pages de la liste se rechargent (total compris). La photo, facultative,
  // part d'abord vers le stockage et la fiche est créée avec son média, en une requête : si l'envoi échoue, rien
  // n'est créé et le formulaire reste ouvert.
  const create = useMutation({
    mutationFn: async ({
      fields,
      photo,
    }: {
      fields: Omit<CreateDecoratorDto, "photoId">
      // La photo recadrée ; absente : le décorateur n'a pas de photo.
      photo?: File
    }) => {
      const photoId = photo ? (await uploadDecoratorPhotoApi(photo)).id : null
      return createDecoratorApi({ ...fields, photoId })
    },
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

  // La fiche et/ou la photo en une seule action : les champs modifiés partent d'abord (`PATCH /decorator/[id]`),
  // puis la photo (envoi, puis `PATCH /decorator/[id]/photo`), un seul toast. Si la photo échoue, la fiche est
  // déjà enregistrée, d'où l'invalidation aussi en cas d'échec (`onSettled`) : la liste ne doit pas montrer
  // l'ancienne fiche.
  const update = useMutation({
    mutationFn: async ({
      id,
      fields,
      photo,
    }: {
      id: string
      // Les champs de la fiche modifiés ; absent : seule la photo change.
      fields?: UpdateDecoratorDto
      // `File` : une nouvelle photo (déjà recadrée) ; `null` : la retirer ; absent : elle ne change pas.
      photo?: File | null
    }) => {
      const updated = fields ? await updateDecoratorApi(id, fields) : null
      return photo !== undefined ? savePhoto(id, photo) : updated
    },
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

  // Poser, changer (`File`) ou retirer (`null`) la photo seule (fenêtre « Changer la photo ») : la ligne
  // (avatar) et la fiche se rechargent.
  const updatePhoto = useMutation({
    mutationFn: ({ id, photo }: { id: string; photo: File | null }) =>
      savePhoto(id, photo),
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

  // Les réalisations : les images nouvelles partent d'abord, puis la liste complète est enregistrée. `uploaded`
  // (id local → média) garde ce qui est déjà écrit : après un échec, réessayer ne le renvoie pas.
  const updateWorks = useMutation({
    mutationFn: async ({
      id,
      works,
      uploaded,
    }: {
      id: string
      // La liste voulue, dans l'ordre : les images déjà là (leur id est celui du média) et les nouvelles.
      works: (LocalWork & { id: string })[]
      uploaded: Map<string, string>
    }) => {
      const pending = works.filter(
        (work) => work.url?.startsWith("blob:") && !uploaded.has(work.id)
      )
      if (pending.length > 0) {
        const outcomes = await uploadDecoratorWorksApi(pending)
        outcomes.forEach((outcome, index) => {
          if (outcome.ok) uploaded.set(pending[index].id, outcome.mediaId)
        })
        const failed = outcomes.filter((outcome) => !outcome.ok)
        if (failed.length > 0) {
          const reasons = new Set(failed.flatMap(({ reason }) => reason ?? []))
          throw new BadRequest(
            [...reasons].join(" ") || DECORATOR.works.manage.notSent
          )
        }
      }
      return replaceDecoratorWorksApi(id, {
        mediaIds: works.map((work) => uploaded.get(work.id) ?? work.id),
      })
    },
    onSuccess: (saved, { id }) => {
      // La fiche montre aussitôt la liste enregistrée.
      queryClient.setQueryData(DECORATORS.works(id), saved)
      toast.success({ title: DECORATOR.success.updateWorks })
    },
    onError: (error: Error, { id }) => {
      // Un retrait a pu aboutir en partie (stockage) : on relit.
      queryClient.invalidateQueries({ queryKey: DECORATORS.works(id) })
      toast.error({
        title: DECORATOR.error.updateWorks,
        description: userFacingMessage(error),
      })
    },
    // Le nombre d'images de la ligne.
    onSettled: (_data, _error, { id }) => {
      queryClient.invalidateQueries({ queryKey: DECORATORS.collection })
      queryClient.invalidateQueries({ queryKey: DECORATORS.detail(id) })
    },
  })

  // Un décorateur : l'API répond sans corps (204) ou lève. La fiche supprimée est oubliée (la recharger
  // répondrait 404), la liste se recharge.
  const remove = useMutation({
    mutationFn: (id: string) => removeDecoratorApi(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: DECORATORS.detail(id) })
      queryClient.removeQueries({ queryKey: DECORATORS.works(id) })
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
      result.success.forEach((id) => {
        queryClient.removeQueries({ queryKey: DECORATORS.detail(id) })
        queryClient.removeQueries({ queryKey: DECORATORS.works(id) })
      })
      // Un décorateur gardé a pu perdre une partie de ses réalisations.
      result.fail.forEach(({ id }) =>
        queryClient.invalidateQueries({ queryKey: DECORATORS.works(id) })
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

  return { create, update, updatePhoto, updateWorks, remove, removeMany }
}
