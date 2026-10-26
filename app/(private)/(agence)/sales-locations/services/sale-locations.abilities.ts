import { AccountsServicesImpl } from "@/features/accounts/services"
import type { Permission } from "@/features/roles/entities/permissions"
import { RolesServicesImpl } from "@/features/roles/services"

import type { SaleLocationAbilities } from "../types/sale-location"

// Ce que l'utilisateur connecté peut faire sur les locations et ventes. Serveur seulement (session et
// rôle) : seul `page.tsx` l'importe, jamais un composant client. La page masque les actions refusées ;
// c'est l'API qui refuse vraiment.
export async function getSaleLocationAbilities(): Promise<SaleLocationAbilities> {
  const { role } = await AccountsServicesImpl.requireUser()
  const granted = role?.permissions ?? []
  const can = (permission: Permission) =>
    RolesServicesImpl.hasPermission(granted, permission)

  return {
    canRead: can("sale-location:read"),
    canCreate: can("sale-location:create"),
    canUpdate: can("sale-location:update"),
    canDelete: can("sale-location:delete"),
  }
}
