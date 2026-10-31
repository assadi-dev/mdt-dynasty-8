import { AccountsServicesImpl } from "@/features/accounts/services"
import { RolesServicesImpl } from "@/features/roles/services"

import type { AccountAbilities } from "../types/account"

// Ce que l'utilisateur connecté peut faire sur les comptes. Serveur seulement (session et rôle) :
// seul `page.tsx` l'importe, jamais un composant client. La page masque les boutons refusés ;
// c'est l'API qui refuse vraiment.
export async function getAccountAbilities(): Promise<AccountAbilities> {
  const { id, role } = await AccountsServicesImpl.requireUser()
  const granted = role?.permissions ?? []

  return {
    currentUserId: id,
    // Le compte naît avec sa fiche : le service exige les deux droits.
    canCreate:
      RolesServicesImpl.hasPermission(granted, "employee:create") &&
      RolesServicesImpl.hasPermission(granted, "account:create"),
    canSuspend: RolesServicesImpl.hasPermission(granted, "account:suspend"),
    canLift: RolesServicesImpl.hasPermission(granted, "account:unsuspend"),
    canChangeRole: RolesServicesImpl.hasPermission(
      granted,
      "account:assign-role"
    ),
    canResetPassword: RolesServicesImpl.hasPermission(
      granted,
      "account:reset-password"
    ),
    canRevokeSessions: RolesServicesImpl.hasPermission(
      granted,
      "account:revoke-sessions"
    ),
    canEdit: RolesServicesImpl.hasPermission(granted, "employee:update"),
    canDelete:
      RolesServicesImpl.hasPermission(granted, "employee:delete") &&
      RolesServicesImpl.hasPermission(granted, "account:delete"),
  }
}
