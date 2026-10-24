import { AccountsServicesImpl } from "@/features/accounts/services"
import type { Permission } from "@/features/roles/entities/permissions"
import { RolesServicesImpl } from "@/features/roles/services"

import type { PropertyAbilities } from "../types/property"

// L'interrupteur « Disponible » (et « Rendre disponible / indisponible » de la sélection) : l'action
// `update-availability` de la ressource `property` **ou** de la ressource `available-properties`.
function canUpdateAvailability(granted: readonly Permission[]) {
  return (
    RolesServicesImpl.hasPermission(granted, "property:update-availability") ||
    RolesServicesImpl.hasPermission(
      granted,
      "available-properties:update-availability"
    )
  )
}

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
    canUpdateAvailability: canUpdateAvailability(granted),
  }
}

// La page « Biens disponibles » ne propose ni ajout, ni modification, ni suppression. Seule la colonne « Disponible »
// (et son interrupteur) dépend des droits, comme sur la page Biens : voir `canUpdateAvailability`.
export async function getAvailablePropertyAbilities(): Promise<PropertyAbilities> {
  const { role } = await AccountsServicesImpl.requireUser()
  const granted = role?.permissions ?? []

  return {
    canCreate: false,
    canUpdate: false,
    canDelete: false,
    canUpdateAvailability: canUpdateAvailability(granted),
  }
}
