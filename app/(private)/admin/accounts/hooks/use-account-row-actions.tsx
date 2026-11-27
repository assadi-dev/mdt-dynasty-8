"use client"

import { useMemo } from "react"

import type { Account } from "@/features/accounts/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { useChangeEmployeeRoleModal } from "@/app/(private)/dashboard/(entreprise)/employees/hooks/use-change-employee-role-modal"
import { useDeleteEmployeesModal } from "@/app/(private)/dashboard/(entreprise)/employees/hooks/use-delete-employees-modal"
import { useLiftSuspensionsModal } from "@/app/(private)/dashboard/(entreprise)/employees/hooks/use-lift-suspensions-modal"
import { useSuspendEmployeesModal } from "@/app/(private)/dashboard/(entreprise)/employees/hooks/use-suspend-employees-modal"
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
  onRemoved,
}: {
  abilities: AccountAbilities
  // La ligne vient d'être supprimée : la page la retire de la sélection (référence stable).
  onRemoved?: (id: string) => void
}) {
  const { open } = useModalController()
  const { canChangeRole } = abilities
  const requestSuspend = useSuspendEmployeesModal()
  const requestLift = useLiftSuspensionsModal()
  const requestDelete = useDeleteEmployeesModal()
  const requestChangeRole = useChangeEmployeeRoleModal()

  return useMemo(
    () => ({
      suspend: (account: Account) =>
        requestSuspend([toEmployeeTarget(account)]),
      lift: (account: Account) => requestLift([toEmployeeTarget(account)]),
      changeRole: (account: Account) =>
        requestChangeRole([toEmployeeTarget(account)]),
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
          components: <RevokeAccountSessionsModal accounts={[account]} />,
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
      remove: (account: Account) =>
        requestDelete([toEmployeeTarget(account)], () =>
          onRemoved?.(account.id)
        ),
    }),
    [
      open,
      requestSuspend,
      requestLift,
      requestDelete,
      requestChangeRole,
      canChangeRole,
      onRemoved,
    ]
  )
}

export type AccountRowActions = ReturnType<typeof useAccountRowActions>
