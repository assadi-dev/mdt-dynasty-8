import { AccountsServicesImpl } from "@/features/accounts/services"
import { RolesServicesImpl } from "@/features/roles/services"

import type { PropertyAbilities } from "../types/property"

// Ce que l'utilisateur connecté peut faire sur les biens, pour la liste et l'éditeur. Serveur
// seulement (session et rôle) : seuls les `page.tsx` l'importent, jamais un composant client. Les
// pages masquent les actions refusées ; c'est l'API qui refuse vraiment.
export async function getPropertyAbilities(): Promise<PropertyAbilities> {
  const { role } = await AccountsServicesImpl.requireUser()
  const granted = role?.permissions ?? []

  return {
    canCreate: RolesServicesImpl.hasPermission(granted, "property:create"),
    canUpdate: RolesServicesImpl.hasPermission(granted, "property:update"),
    canDelete: RolesServicesImpl.hasPermission(granted, "property:delete"),
  }
}
