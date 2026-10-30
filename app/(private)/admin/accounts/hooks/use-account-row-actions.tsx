"use client"

import { useMemo } from "react"

import type { Account } from "@/features/accounts/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { ChangeEmployeeRoleModal } from "../../../(entreprise)/employes/components/modal/change-employee-role-modal"
import { useDeleteEmployeesModal } from "../../../(entreprise)/employes/hooks/use-delete-employees-modal"
import { useLiftSuspensionsModal } from "../../../(entreprise)/employes/hooks/use-lift-suspensions-modal"
import { useSuspendEmployeesModal } from "../../../(entreprise)/employes/hooks/use-suspend-employees-modal"
import { EditAccountModal } from "../components/modal/edit-account-modal"
import { ResetAccountPasswordModal } from "../components/modal/reset-account-password-modal"
import { RevokeAccountSessionsModal } from "../components/modal/revoke-account-sessions-modal"
import { toEmployeeTarget } from "../services/accounts.utils"
import type { AccountAbilities } from "../types/account"

// Les actions du menu « ⋮ » d'une ligne. Un compte est toujours porté par une fiche, et le service des
// employés orchestre les deux : `suspend`, `lift`, `changeRole` et `remove` ouvrent **les fenêtres de
// la page Employés** (mêmes formulaires, mêmes règles, mêmes toasts), sur la fiche du compte
// (`toEmployeeTarget`) : supprimer un compte archive aussi sa fiche ; `edit` ouvre « Modifier la
// fiche » une fois la fiche chargée (`EditAccountModal`). `resetPassword` (confirmation, puis le mot
// de passe généré, montré une seule fois) et `revokeSessions` (confirmation) sont propres à la page.
export function useAccountRowActions({
  abilities,
}: {
  abilities: AccountAbilities
}) {
  const { open } = useModalController()
  const { canChangeRole } = abilities
  const requestSuspend = useSuspendEmployeesModal()
  const requestLift = useLiftSuspensionsModal()
  const requestDelete = useDeleteEmployeesModal()

  return useMemo(
    () => ({
      suspend: (account: Account) =>
        requestSuspend([toEmployeeTarget(account)]),
      lift: (account: Account) => requestLift([toEmployeeTarget(account)]),
      // Un formulaire d'un seul champ : 480 px (`md`), et un faux clic à côté ne le ferme pas.
      changeRole: (account: Account) =>
        open({
          components: (
            <ChangeEmployeeRoleModal employee={toEmployeeTarget(account)} />
          ),
          size: "md",
          disablePointerDismissal: true,
        }),
      // Le mot de passe affiché ne doit pas disparaître sur un faux clic à côté : il n'est montré
      // qu'une fois.
      resetPassword: (account: Account) =>
        open({
          components: <ResetAccountPasswordModal account={account} />,
          size: "md",
          disablePointerDismissal: true,
        }),
      // Une confirmation, pas une alerte : rien n'est détruit, le compte se reconnecte.
      revokeSessions: (account: Account) =>
        open({
          components: <RevokeAccountSessionsModal account={account} />,
          size: "md",
        }),
      // Comme « Modifier la fiche » de la page Employés : 560 px de large, et un faux clic à côté ne
      // vide pas la saisie.
      edit: (account: Account) =>
        open({
          components: (
            <EditAccountModal account={account} canChangeRole={canChangeRole} />
          ),
          size: "lg",
          contentClassName: "sm:max-w-[560px]",
          disablePointerDismissal: true,
        }),
      remove: (account: Account) => requestDelete([toEmployeeTarget(account)]),
    }),
    [open, requestSuspend, requestLift, requestDelete, canChangeRole]
  )
}

export type AccountRowActions = ReturnType<typeof useAccountRowActions>
