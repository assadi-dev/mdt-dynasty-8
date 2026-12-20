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

// Des réalisations à enregistrer : la liste voulue, dans l'ordre (les images déjà là, dont l'id est celui du média,
// et les nouvelles), et `uploaded` (id local → média), qui garde ce qui est déjà écrit : après un échec, réessayer ne
// le renvoie pas.
export type WorksChanges = {
  items: (LocalWork & { id: string })[]
  uploaded: Map<string, string>
}

// Envoie les images encore sur l'appareil. Lève si l'une d'elles est refusée.
async function sendPendingWorks({ items, uploaded }: WorksChanges) {
  const pending = items.filter(
    (work) => work.url?.startsWith("blob:") && !uploaded.has(work.id)
  )
  if (pending.length === 0) return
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

// La liste complète, une fois les images envoyées : ce qui n'y est plus est effacé.
const saveWorks = (id: string, { items, uploaded }: WorksChanges) =>
  replaceDecoratorWorksApi(id, {
    mediaIds: items.map((work) => uploaded.get(work.id) ?? work.id),
  })

// Les actions d'écriture d'un décorateur. Chacune invalide les lectures qu'elle touche, et seulement
// celles-là, puis notifie par un toast : `create`, `update`, `updatePhoto`, `updateWorks`, `remove` et `removeMany`.
// La liste publique du catalogue n'a pas de clé ici : elle appartient à sa propre page.
export function useDecoratorMutation() {
  const queryClient = useQueryClient()

  // Un décorateur de plus : toutes les pages de la liste se rechargent (total compris). Les images des réalisations et
  // la photo, facultatives, partent d'abord vers le stockage, puis la fiche est créée avec son média : si un envoi
  // échoue, rien n'est créé et le formulaire reste ouvert. La liste des réalisations se pose ensuite, sur la fiche
  // créée : si elle seule échoue, le décorateur existe déjà (recommencer le créerait deux fois), la mutation réussit et
  // le toast dit de les ajouter depuis sa ligne.
  const create = useMutation({
    mutationFn: async ({
      fields,
      photo,
      works,
    }: {
      fields: Omit<CreateDecoratorDto, "photoId">
      // La photo recadrée ; absente : le décorateur n'a pas de photo.
      photo?: File
      // Absentes : le décorateur n'a pas de réalisation.
      works?: WorksChanges
    }) => {
      if (works) await sendPendingWorks(works)
      const photoId = photo ? (await uploadDecoratorPhotoApi(photo)).id : null
      const decorator = await createDecoratorApi({ ...fields, photoId })
      if (!works) return { decorator }
      try {
        await saveWorks(decorator.id, works)
        return { decorator }
      } catch (worksError) {
        return { decorator, worksError }
      }
    },
    onSuccess: ({ worksError }) => {
      queryClient.invalidateQueries({ queryKey: DECORATORS.collection })
      if (!worksError) {
        toast.success({ title: DECORATOR.success.create })
        return
      }
      toast.warning({
        title: DECORATOR.partial.create,
        description: userFacingMessage(worksError),
      })
    },
    onError: (error: Error) =>
      toast.error({
        title: DECORATOR.error.create,
        description: userFacingMessage(error),
      }),
  })

  // La fiche, la photo et les réalisations en une seule action, un seul toast. Les images nouvelles partent d'abord :
  // si une est refusée, rien n'est modifié. Puis les champs (`PATCH /decorator/[id]`), la photo (envoi, puis
  // `PATCH /decorator/[id]/photo`) et la liste des réalisations. Si une étape échoue, les précédentes sont
  // enregistrées, d'où l'invalidation aussi en cas d'échec (`onSettled`) : la liste ne doit pas montrer l'ancienne
  // fiche.
  const update = useMutation({
    mutationFn: async ({
      id,
      fields,
      photo,
      works,
    }: {
      id: string
      // Les champs de la fiche modifiés ; absent : ils ne changent pas.
      fields?: UpdateDecoratorDto
      // `File` : une nouvelle photo (déjà recadrée) ; `null` : la retirer ; absent : elle ne change pas.
      photo?: File | null
      // Absentes : les réalisations ne changent pas.
      works?: WorksChanges
    }) => {
      if (works) await sendPendingWorks(works)
      let decorator = fields ? await updateDecoratorApi(id, fields) : null
      if (photo !== undefined) decorator = await savePhoto(id, photo)
      if (works) {
        queryClient.setQueryData(
          DECORATORS.works(id),
          await saveWorks(id, works)
        )
      }
      return decorator
    },
    onSuccess: () => toast.success({ title: DECORATOR.success.update }),
    onError: (error: Error, { id, works }) => {
      // Un retrait a pu aboutir en partie (stockage) : on relit.
      if (works) {
        queryClient.invalidateQueries({ queryKey: DECORATORS.works(id) })
      }
      toast.error({
        title: DECORATOR.error.update,
        description: userFacingMessage(error),
      })
    },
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

  // Les réalisations seules (« Gérer les images ») : les images nouvelles partent d'abord, puis la liste complète.
  const updateWorks = useMutation({
    mutationFn: async ({
      id,
      works,
      uploaded,
    }: {
      id: string
      works: WorksChanges["items"]
      uploaded: WorksChanges["uploaded"]
    }) => {
      const changes = { items: works, uploaded }
      await sendPendingWorks(changes)
      return saveWorks(id, changes)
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
