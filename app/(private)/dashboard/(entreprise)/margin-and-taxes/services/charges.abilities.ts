import type { Permission } from "@/features/roles/entities/permissions"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { RolesServicesImpl } from "@/features/roles/services"

import type { ChargesAbilities } from "../types/charges"

// Ce que l'utilisateur connecté peut faire sur les marges, les taxes et les secteurs. Serveur seulement (session
// et rôle) : seul `page.tsx` l'importe, jamais un composant client. La page masque les boutons
// refusés ; c'est l'API qui refuse vraiment.
export async function getChargesAbilities(): Promise<ChargesAbilities> {
  const { role } = await AccountsServicesImpl.requireUser()
  const granted = role?.permissions ?? []
  const can = (permission: Permission) =>
    RolesServicesImpl.hasPermission(granted, permission)

  return {
    margin: {
      canRead: can("transaction-type:read"),
      canCreate: can("transaction-type:create"),
      canUpdate: can("transaction-type:update"),
      canDelete: can("transaction-type:delete"),
      canAssignZone: can("transaction-type:update") && can("zone:read"),
    },
    tax: {
      canRead: can("tax:read"),
      canCreate: can("tax:create"),
      canUpdate: can("tax:update"),
      canDelete: can("tax:delete"),
    },
    zone: {
      canRead: can("zone:read"),
      canCreate: can("zone:create"),
      canUpdate: can("zone:update"),
      canDelete: can("zone:delete"),
    },
  }
}
