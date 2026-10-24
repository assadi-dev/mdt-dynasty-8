"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { MARGIN } from "@/constants/margin"
import type {
  CreateTransactionTypeDto,
  UpdateTransactionTypeDto,
} from "@/features/transaction-types/dto/schema"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import {
  createMarginApi,
  removeMarginApi,
  removeMarginsApi,
  updateMarginApi,
} from "../services/margins.api"
import { MARGINS } from "../services/margins.queries"
import { toFailureReasons } from "../services/charges.utils"

// Les actions d'écriture d'une marge : `create`, `update`, `remove` et `removeMany`. Chacune invalide
// les lectures qu'elle touche (`MARGINS.collection` : les pages et le total de l'onglet), puis
// notifie par un toast. Il n'y a pas de fiche à part, donc rien à oublier.
export function useMarginMutation() {
  const queryClient = useQueryClient()
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: MARGINS.collection })

  const create = useMutation({
    mutationFn: (dto: CreateTransactionTypeDto) => createMarginApi(dto),
    onSuccess: () => {
      refresh()
      toast.success({ title: MARGIN.success.create })
    },
    onError: (error: Error) =>
      toast.error({
        title: MARGIN.error.create,
        description: userFacingMessage(error),
      }),
  })

  const update = useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateTransactionTypeDto }) =>
      updateMarginApi(id, dto),
    onSuccess: () => {
      refresh()
      toast.success({ title: MARGIN.success.update })
    },
    onError: (error: Error) =>
      toast.error({
        title: MARGIN.error.update,
        description: userFacingMessage(error),
      }),
  })

  // Une marge : l'API répond sans corps (204) ou lève.
  const remove = useMutation({
    mutationFn: (id: string) => removeMarginApi(id),
    onSuccess: () => {
      refresh()
      toast.success({ title: MARGIN.success.delete })
    },
    onError: (error: Error) =>
      toast.error({
        title: MARGIN.error.delete,
        description: userFacingMessage(error),
      }),
  })

  // Plusieurs marges : l'API répond marge par marge. La liste se recharge toujours, même en échec
  // partiel. Tout réussi : toast de réussite ; rien de supprimé : toast d'erreur avec les raisons ;
  // entre les deux : avertissement.
  const removeMany = useMutation({
    mutationFn: (ids: string[]) => removeMarginsApi(ids),
    onSuccess: (result) => {
      refresh()
      if (result.fail.length === 0) {
        toast.success({ title: MARGIN.success.deleteMany })
      } else if (result.success.length === 0) {
        toast.error({
          title: MARGIN.error.deleteMany,
          description: toFailureReasons(result.fail),
        })
      } else {
        toast.warning({
          title: MARGIN.partial.deleteMany,
          description: toFailureReasons(result.fail),
        })
      }
    },
    onError: (error: Error) =>
      toast.error({
        title: MARGIN.error.deleteMany,
        description: userFacingMessage(error),
      }),
  })

  return { create, update, remove, removeMany }
}
