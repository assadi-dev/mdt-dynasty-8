"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { ACCOUNT } from "@/constants/account"
import type { ManyEmployeesResult } from "@/features/employees/dto/schema"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import {
  resetAccountPasswordApi,
  revokeAccountSessionsApi,
  revokeAccountsSessionsApi,
  revokeAllAccountsSessionsApi,
} from "../services/accounts.api"
import { ACCOUNTS } from "../services/accounts.queries"

// Les raisons d'échec d'une action multiple, sans doublon.
const failureReasons = ({ fail }: ManyEmployeesResult) =>
  [...new Set(fail.map(({ reason }) => reason))].join(" ")

// Les écritures propres à la page Comptes. Suspendre, lever la suspension et attribuer un rôle
// passent par les fenêtres et la mutation de la page Employés (`useEmployeeMutation`), qui
// invalident aussi la liste des comptes.
export function useAccountMutation() {
  const queryClient = useQueryClient()

  // Un nouveau mot de passe : rien de ce que la liste affiche ne change (les sessions fermées n'y
  // figurent qu'à travers « Dernière connexion », qui se relit au prochain chargement). Le mot de
  // passe revient dans le résultat : la fenêtre l'affiche une seule fois.
  const resetPassword = useMutation({
    mutationFn: (employeeId: string) => resetAccountPasswordApi(employeeId),
    onSuccess: () => toast.success({ title: ACCOUNT.success.resetPassword }),
    onError: (error: Error) =>
      toast.error({
        title: ACCOUNT.error.resetPassword,
        description: userFacingMessage(error),
      }),
  })

  // Toutes les sessions fermées : « Dernière connexion » passe à « — », la liste se recharge.
  const revokeSessions = useMutation({
    mutationFn: (employeeId: string) => revokeAccountSessionsApi(employeeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ACCOUNTS.collection })
      toast.success({ title: ACCOUNT.success.revokeSessions })
    },
    onError: (error: Error) =>
      toast.error({
        title: ACCOUNT.error.revokeSessions,
        description: userFacingMessage(error),
      }),
  })

  // Plusieurs comptes cochés : l'API répond compte par compte. La liste se recharge toujours, même en
  // échec partiel. Tout réussi : réussite ; rien : erreur avec les raisons ; entre les deux :
  // avertissement.
  const revokeSessionsMany = useMutation({
    mutationFn: (employeeIds: string[]) =>
      revokeAccountsSessionsApi(employeeIds),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ACCOUNTS.collection })
      if (result.fail.length === 0) {
        toast.success({ title: ACCOUNT.success.revokeSessionsMany })
      } else if (result.success.length === 0) {
        toast.error({
          title: ACCOUNT.error.revokeSessionsMany,
          description: failureReasons(result),
        })
      } else {
        toast.warning({
          title: ACCOUNT.partial.revokeSessionsMany,
          description: failureReasons(result),
        })
      }
    },
    onError: (error: Error) =>
      toast.error({
        title: ACCOUNT.error.revokeSessionsMany,
        description: userFacingMessage(error),
      }),
  })

  // « Tout déconnecter » : la liste se recharge (« Dernière connexion » passe à « — »). Le toast dit
  // combien de comptes ont été déconnectés, ou qu'il n'y en avait aucun.
  const revokeAllSessions = useMutation({
    mutationFn: revokeAllAccountsSessionsApi,
    onSuccess: ({ count }) => {
      queryClient.invalidateQueries({ queryKey: ACCOUNTS.collection })
      if (count === 0) {
        toast.info({ title: ACCOUNT.revokeAll.none })
      } else {
        toast.success({
          title: `${count} ${count > 1 ? ACCOUNT.revokeAll.doneMany : ACCOUNT.revokeAll.doneOne}`,
        })
      }
    },
    onError: (error: Error) =>
      toast.error({
        title: ACCOUNT.error.revokeAll,
        description: userFacingMessage(error),
      }),
  })

  return {
    resetPassword,
    revokeSessions,
    revokeSessionsMany,
    revokeAllSessions,
  }
}
