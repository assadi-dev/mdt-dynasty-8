import { AccountsServicesImpl } from "@/features/accounts/services"
import { grantablePermissions } from "@/features/roles/entities/permissions"
import { RolesServicesImpl } from "@/features/roles/services"

import type { RoleAbilities } from "../types/role"

// Ce que l'utilisateur connecté peut faire sur les rôles. Serveur seulement (session et rôle) : seul
// `page.tsx` l'importe, jamais un composant client. La page masque les boutons refusés ; c'est l'API
// qui refuse vraiment.
export async function getRoleAbilities(): Promise<RoleAbilities> {
  const { role } = await AccountsServicesImpl.requireUser()
  const granted = role?.permissions ?? []

  return {
    canCreate: RolesServicesImpl.hasPermission(granted, "role:create"),
    canUpdate: RolesServicesImpl.hasPermission(granted, "role:update"),
    canDelete: RolesServicesImpl.hasPermission(granted, "role:delete"),
    actorLevel: role?.level ?? Number.MAX_SAFE_INTEGER,
    // Le rôle système a tout le catalogue (`role.permissions`), moins ce qui est réservé au système.
    grantable: grantablePermissions(granted),
  }
}
