import { AccountsServicesImpl } from "@/features/accounts/services"
import { RolesServicesImpl } from "@/features/roles/services"

import type { DecoratorAbilities } from "../types/decorator"

// Ce que l'utilisateur connecté peut faire sur les décorateurs. Serveur seulement (session et rôle) : seul
// `page.tsx` l'importe, jamais un composant client. La page masque les boutons refusés ; c'est l'API qui
// refuse vraiment.
export async function getDecoratorAbilities(): Promise<DecoratorAbilities> {
  const { role } = await AccountsServicesImpl.requireUser()
  const granted = role?.permissions ?? []

  return {
    canCreate: RolesServicesImpl.hasPermission(granted, "decorator:create"),
    canUpdate: RolesServicesImpl.hasPermission(granted, "decorator:update"),
    canUpdatePhoto: RolesServicesImpl.hasPermission(
      granted,
      "decorator:update-photo"
    ),
    canDelete: RolesServicesImpl.hasPermission(granted, "decorator:delete"),
    canViewWorks: RolesServicesImpl.hasPermission(granted, "decorator:read"),
    canUpdateWorks: RolesServicesImpl.hasPermission(
      granted,
      "decorator:update-works"
    ),
  }
}
