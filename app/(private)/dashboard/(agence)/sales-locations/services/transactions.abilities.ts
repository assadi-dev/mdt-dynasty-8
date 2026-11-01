import { AccountsServicesImpl } from "@/features/accounts/services"
import type { Permission } from "@/features/roles/entities/permissions"
import { RolesServicesImpl } from "@/features/roles/services"

import type { TransactionAbilities } from "../types/transaction"

// Ce que l'utilisateur connecté peut faire sur les locations et ventes. Serveur seulement (session et
// rôle) : seul `page.tsx` l'importe, jamais un composant client. La page masque les actions refusées ;
// c'est l'API qui refuse vraiment.
export async function getTransactionAbilities(): Promise<TransactionAbilities> {
  const { role } = await AccountsServicesImpl.requireUser()
  const granted = role?.permissions ?? []
  const can = (permission: Permission) =>
    RolesServicesImpl.hasPermission(granted, permission)

  return {
    canRead: can("transaction:read"),
    canCreate: can("transaction:create"),
    canUpdate: can("transaction:update"),
    canDelete: can("transaction:delete"),
  }
}
