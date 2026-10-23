import { AccountsServicesImpl } from "@/features/accounts/services"
import { RolesServicesImpl } from "@/features/roles/services"

import type { ClientAbilities } from "../types/client"

// Ce que l'utilisateur connecté peut faire sur les clients, pour la liste et la fiche. Serveur
// seulement (session et rôle) : seuls les `page.tsx` l'importent, jamais un composant client. La
// page masque les boutons refusés ; c'est l'API qui refuse vraiment.
export async function getClientAbilities(): Promise<ClientAbilities> {
  const { role } = await AccountsServicesImpl.requireUser()
  const granted = role?.permissions ?? []

  return {
    canCreate: RolesServicesImpl.hasPermission(granted, "client:create"),
    canUpdate: RolesServicesImpl.hasPermission(granted, "client:update"),
    canDelete: RolesServicesImpl.hasPermission(granted, "client:delete"),
  }
}
