import { AccountsServicesImpl } from "@/features/accounts/services"
import { RolesServicesImpl } from "@/features/roles/services"

import type { EmployeeAbilities } from "../types/employee"

// Ce que l'utilisateur connecté peut faire sur les employés. Serveur seulement (session et rôle) :
// seul `page.tsx` l'importe, jamais un composant client. La page masque les boutons refusés ;
// c'est l'API qui refuse vraiment.
export async function getEmployeeAbilities(): Promise<EmployeeAbilities> {
  const { role } = await AccountsServicesImpl.requireUser()
  const granted = role?.permissions ?? []

  return {
    // Le compte est créé avec la fiche : le service exige les deux droits.
    canCreate:
      RolesServicesImpl.hasPermission(granted, "employee:create") &&
      RolesServicesImpl.hasPermission(granted, "account:create"),
    canUpdate: RolesServicesImpl.hasPermission(granted, "employee:update"),
    canChangeRole: RolesServicesImpl.hasPermission(
      granted,
      "account:assign-role"
    ),
    canChangePassword: RolesServicesImpl.hasPermission(
      granted,
      "account:reset-password"
    ),
    canSuspend: RolesServicesImpl.hasPermission(granted, "account:block"),
    // Le compte est supprimé avec la fiche : le service exige les deux droits.
    canDelete:
      RolesServicesImpl.hasPermission(granted, "employee:delete") &&
      RolesServicesImpl.hasPermission(granted, "account:delete"),
  }
}
