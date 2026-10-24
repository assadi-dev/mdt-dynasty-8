"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { TAX } from "@/constants/tax"
import type { CreateTaxDto, UpdateTaxDto } from "@/features/taxes/dto/schema"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import { toFailureReasons } from "../services/charges.utils"
import {
  createTaxApi,
  removeTaxApi,
  removeTaxesApi,
  updateTaxApi,
} from "../services/taxes.api"
import { TAXES } from "../services/taxes.queries"

// Les actions d'écriture d'une taxe : `create`, `update`, `remove` et `removeMany`. Chacune invalide
// les lectures qu'elle touche (`TAXES.collection` : les pages et le total de l'onglet), puis notifie
// par un toast. Il n'y a pas de fiche à part, donc rien à oublier.
export function useTaxMutation() {
  const queryClient = useQueryClient()
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: TAXES.collection })

  const create = useMutation({
    mutationFn: (dto: CreateTaxDto) => createTaxApi(dto),
    onSuccess: () => {
      refresh()
      toast.success({ title: TAX.success.create })
    },
    onError: (error: Error) =>
      toast.error({
        title: TAX.error.create,
        description: userFacingMessage(error),
      }),
  })

  const update = useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateTaxDto }) =>
      updateTaxApi(id, dto),
    onSuccess: () => {
      refresh()
      toast.success({ title: TAX.success.update })
    },
    onError: (error: Error) =>
      toast.error({
        title: TAX.error.update,
        description: userFacingMessage(error),
      }),
  })

  // Une taxe : l'API répond sans corps (204) ou lève.
  const remove = useMutation({
    mutationFn: (id: string) => removeTaxApi(id),
    onSuccess: () => {
      refresh()
      toast.success({ title: TAX.success.delete })
    },
    onError: (error: Error) =>
      toast.error({
        title: TAX.error.delete,
        description: userFacingMessage(error),
      }),
  })

  // Plusieurs taxes : l'API répond taxe par taxe. La liste se recharge toujours, même en échec
  // partiel. Tout réussi : toast de réussite ; rien de supprimé : toast d'erreur avec les raisons ;
  // entre les deux : avertissement.
  const removeMany = useMutation({
    mutationFn: (ids: string[]) => removeTaxesApi(ids),
    onSuccess: (result) => {
      refresh()
      if (result.fail.length === 0) {
        toast.success({ title: TAX.success.deleteMany })
      } else if (result.success.length === 0) {
        toast.error({
          title: TAX.error.deleteMany,
          description: toFailureReasons(result.fail),
        })
      } else {
        toast.warning({
          title: TAX.partial.deleteMany,
          description: toFailureReasons(result.fail),
        })
      }
    },
    onError: (error: Error) =>
      toast.error({
        title: TAX.error.deleteMany,
        description: userFacingMessage(error),
      }),
  })

  return { create, update, remove, removeMany }
}
