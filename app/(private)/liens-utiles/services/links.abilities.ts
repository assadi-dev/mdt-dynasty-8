import { AccountsServicesImpl } from "@/features/accounts/services"
import { RolesServicesImpl } from "@/features/roles/services"

import type { LinkAbilities } from "../types/link"

// Ce que l'utilisateur connecté peut faire sur les liens. Serveur seulement (session et rôle) :
// seuls les `page.tsx` l'importent, jamais un composant client. La page masque les actions
// refusées ; c'est l'API qui refuse vraiment.
export async function getLinkAbilities(): Promise<LinkAbilities> {
  const { role } = await AccountsServicesImpl.requireUser()
  const granted = role?.permissions ?? []
  const can = (
    permission: Parameters<typeof RolesServicesImpl.hasPermission>[1]
  ) => RolesServicesImpl.hasPermission(granted, permission)

  return {
    canCreate: can("link:create"),
    canUpdate: can("link:update"),
    canDelete: can("link:delete"),
    canPublish: can("link:publish"),
    isSystem: role?.kind === "system",
  }
}
