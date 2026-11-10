"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { ZONE } from "@/constants/zone"
import type { CreateZoneDto, UpdateZoneDto } from "@/features/zones/dto/schema"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import { toFailureReasons } from "../services/charges.utils"
import {
  createZoneApi,
  removeZoneApi,
  removeZonesApi,
  updateZoneApi,
} from "../services/zones.api"
import { ZONES } from "../services/zones.queries"

// Les actions d'écriture d'un secteur : `create`, `update`, `remove` et `removeMany`. Chacune invalide
// les lectures qu'elle touche (`ZONES.collection` : les pages, le total de l'onglet et la liste de choix
// de l'affectation des employés), puis notifie par un toast. Il n'y a pas de fiche à part, donc rien à
// oublier.
export function useZoneMutation() {
  const queryClient = useQueryClient()
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ZONES.collection })

  const create = useMutation({
    mutationFn: (dto: CreateZoneDto) => createZoneApi(dto),
    onSuccess: () => {
      refresh()
      toast.success({ title: ZONE.success.create })
    },
    onError: (error: Error) =>
      toast.error({
        title: ZONE.error.create,
        description: userFacingMessage(error),
      }),
  })

  const update = useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateZoneDto }) =>
      updateZoneApi(id, dto),
    onSuccess: () => {
      refresh()
      toast.success({ title: ZONE.success.update })
    },
    onError: (error: Error) =>
      toast.error({
        title: ZONE.error.update,
        description: userFacingMessage(error),
      }),
  })

  // Un secteur : l'API répond sans corps (204) ou lève.
  const remove = useMutation({
    mutationFn: (id: string) => removeZoneApi(id),
    onSuccess: () => {
      refresh()
      toast.success({ title: ZONE.success.delete })
    },
    onError: (error: Error) =>
      toast.error({
        title: ZONE.error.delete,
        description: userFacingMessage(error),
      }),
  })

  // Plusieurs secteurs : l'API répond secteur par secteur. La liste se recharge toujours, même en
  // échec partiel. Tout réussi : toast de réussite ; rien de supprimé : toast d'erreur avec les
  // raisons ; entre les deux : avertissement.
  const removeMany = useMutation({
    mutationFn: (ids: string[]) => removeZonesApi(ids),
    onSuccess: (result) => {
      refresh()
      if (result.fail.length === 0) {
        toast.success({ title: ZONE.success.deleteMany })
      } else if (result.success.length === 0) {
        toast.error({
          title: ZONE.error.deleteMany,
          description: toFailureReasons(result.fail),
        })
      } else {
        toast.warning({
          title: ZONE.partial.deleteMany,
          description: toFailureReasons(result.fail),
        })
      }
    },
    onError: (error: Error) =>
      toast.error({
        title: ZONE.error.deleteMany,
        description: userFacingMessage(error),
      }),
  })

  return { create, update, remove, removeMany }
}
