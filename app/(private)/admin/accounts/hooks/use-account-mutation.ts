"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { ACCOUNT } from "@/constants/account"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import {
  resetAccountPasswordApi,
  revokeAccountSessionsApi,
  revokeAllAccountsSessionsApi,
} from "../services/accounts.api"
import { ACCOUNTS } from "../services/accounts.queries"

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

  return { resetPassword, revokeSessions, revokeAllSessions }
}
