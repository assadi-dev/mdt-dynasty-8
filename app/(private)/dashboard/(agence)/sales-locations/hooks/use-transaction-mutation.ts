"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { TRANSACTION } from "@/constants/transaction"
import type {
  CreateTransactionDto,
  UpdateTransactionDto,
} from "@/features/transactions/dto/schema"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import {
  createTransactionApi,
  removeTransactionApi,
  removeTransactionsApi,
  updateTransactionApi,
} from "../services/transactions.api"
import { TRANSACTIONS } from "../services/transactions.queries"
import { toFailureReasons } from "../services/transactions.utils"

// Les actions d'écriture d'une location ou vente : `create`, `update`, `remove` et `removeMany`. Chacune
// invalide les lectures qu'elle touche (`TRANSACTIONS.collection`), puis notifie par un toast. Il n'y a
// pas de fiche à part, donc rien à oublier. Enregistrer une transaction ne change pas la disponibilité du
// bien (elle se gère à la main depuis la page Biens) : les biens ne sont pas rechargés.
export function useTransactionMutation() {
  const queryClient = useQueryClient()
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: TRANSACTIONS.collection })

  const create = useMutation({
    mutationFn: (dto: CreateTransactionDto) => createTransactionApi(dto),
    onSuccess: () => {
      refresh()
      toast.success({ title: TRANSACTION.success.create })
    },
    onError: (error: Error) =>
      toast.error({
        title: TRANSACTION.error.create,
        description: userFacingMessage(error),
      }),
  })

  const update = useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateTransactionDto }) =>
      updateTransactionApi(id, dto),
    onSuccess: () => {
      refresh()
      toast.success({ title: TRANSACTION.success.update })
    },
    onError: (error: Error) =>
      toast.error({
        title: TRANSACTION.error.update,
        description: userFacingMessage(error),
      }),
  })

  // Une transaction : l'API répond sans corps (204) ou lève.
  const remove = useMutation({
    mutationFn: (id: string) => removeTransactionApi(id),
    onSuccess: () => {
      refresh()
      toast.success({ title: TRANSACTION.success.delete })
    },
    onError: (error: Error) =>
      toast.error({
        title: TRANSACTION.error.delete,
        description: userFacingMessage(error),
      }),
  })

  // Plusieurs transactions : l'API répond une par une. La liste se recharge toujours, même en échec
  // partiel. Tout réussi : toast de réussite ; rien de supprimé : toast d'erreur avec les raisons ; entre
  // les deux : avertissement.
  const removeMany = useMutation({
    mutationFn: (ids: string[]) => removeTransactionsApi(ids),
    onSuccess: (result) => {
      refresh()
      if (result.fail.length === 0) {
        toast.success({ title: TRANSACTION.success.deleteMany })
      } else if (result.success.length === 0) {
        toast.error({
          title: TRANSACTION.error.deleteMany,
          description: toFailureReasons(result.fail),
        })
      } else {
        toast.warning({
          title: TRANSACTION.partial.deleteMany,
          description: toFailureReasons(result.fail),
        })
      }
    },
    onError: (error: Error) =>
      toast.error({
        title: TRANSACTION.error.deleteMany,
        description: userFacingMessage(error),
      }),
  })

  return { create, update, remove, removeMany }
}
