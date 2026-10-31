"use client"

import type { Account } from "@/features/accounts/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { useChangeEmployeeRoleModal } from "@/app/(private)/dashboard/(entreprise)/employees/hooks/use-change-employee-role-modal"
import { useDeleteEmployeesModal } from "@/app/(private)/dashboard/(entreprise)/employees/hooks/use-delete-employees-modal"
import { useLiftSuspensionsModal } from "@/app/(private)/dashboard/(entreprise)/employees/hooks/use-lift-suspensions-modal"
import { useSuspendEmployeesModal } from "@/app/(private)/dashboard/(entreprise)/employees/hooks/use-suspend-employees-modal"
import { RevokeAccountSessionsModal } from "../components/modal/revoke-account-sessions-modal"
import { toEmployeeTarget } from "../services/accounts.utils"

// Les actions groupées de la barre de sélection : les mêmes fenêtres que les actions de ligne (celles
// de la page Employés, sur les fiches des comptes cochés : `toEmployeeTarget` ; et la déconnexion,
// propre à la page). `onDone` vide la sélection une fois l'action faite.
export function useAccountsSelectionActions({
  onDone,
}: {
  onDone: () => void
}) {
  const { open } = useModalController()
  const requestSuspend = useSuspendEmployeesModal()
  const requestLift = useLiftSuspensionsModal()
  const requestChangeRole = useChangeEmployeeRoleModal()
  const requestDelete = useDeleteEmployeesModal()
  const targets = (accounts: Account[]) => accounts.map(toEmployeeTarget)

  return {
    suspend: (accounts: Account[]) => requestSuspend(targets(accounts), onDone),
    lift: (accounts: Account[]) => requestLift(targets(accounts), onDone),
    changeRole: (accounts: Account[]) =>
      requestChangeRole(targets(accounts), onDone),
    // Une confirmation, pas une alerte : rien n'est détruit, les comptes se reconnectent.
    revokeSessions: (accounts: Account[]) =>
      open({
        components: (
          <RevokeAccountSessionsModal accounts={accounts} onDone={onDone} />
        ),
        size: "md",
      }),
    remove: (accounts: Account[]) => requestDelete(targets(accounts), onDone),
  }
}
