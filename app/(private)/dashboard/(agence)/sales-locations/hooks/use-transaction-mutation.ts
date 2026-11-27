"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { TRANSACTION } from "@/constants/transaction"
import type {
  CreateTransactionDto,
  ManyTransactionsResult,
  SetStatusManyTransactionsDto,
  UpdateTransactionDto,
} from "@/features/transactions/dto/schema"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import {
  createTransactionApi,
  removeTransactionApi,
  removeTransactionsApi,
  setTransactionsStatusApi,
  updateTransactionApi,
} from "../services/transactions.api"
import { TRANSACTIONS } from "../services/transactions.queries"
import { toFailureReasons } from "../services/transactions.utils"

// Le toast d'une action multiple. Tout réussi : réussite ; rien de réussi : erreur avec les raisons ; entre les
// deux : avertissement.
function notifyMany(
  action: "deleteMany" | "setStatusMany",
  { success, fail }: ManyTransactionsResult
) {
  if (fail.length === 0) {
    toast.success({ title: TRANSACTION.success[action] })
  } else if (success.length === 0) {
    toast.error({
      title: TRANSACTION.error[action],
      description: toFailureReasons(fail),
    })
  } else {
    toast.warning({
      title: TRANSACTION.partial[action],
      description: toFailureReasons(fail),
    })
  }
}

// Les actions d'écriture d'une location ou vente : `create`, `update`, `remove`, `removeMany` et `setStatusMany`.
// Chacune invalide les lectures qu'elle touche (`TRANSACTIONS.collection`), puis notifie par un toast. Il n'y a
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
  // partiel (`notifyMany` dit le résultat).
  const removeMany = useMutation({
    mutationFn: (ids: string[]) => removeTransactionsApi(ids),
    onSuccess: (result) => {
      refresh()
      notifyMany("deleteMany", result)
    },
    onError: (error: Error) =>
      toast.error({
        title: TRANSACTION.error.deleteMany,
        description: userFacingMessage(error),
      }),
  })

  const setStatusMany = useMutation({
    mutationFn: (dto: SetStatusManyTransactionsDto) =>
      setTransactionsStatusApi(dto),
    onSuccess: (result) => {
      refresh()
      notifyMany("setStatusMany", result)
    },
    onError: (error: Error) =>
      toast.error({
        title: TRANSACTION.error.setStatusMany,
        description: userFacingMessage(error),
      }),
  })

  return { create, update, remove, removeMany, setStatusMany }
}
