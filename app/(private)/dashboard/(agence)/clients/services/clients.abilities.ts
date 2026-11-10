import { AccountsServicesImpl } from "@/features/accounts/services"
import { RolesServicesImpl } from "@/features/roles/services"

import type { ClientAbilities, ClientDetailAbilities } from "../types/client"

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

// Les droits de la fiche d'un client : ceux de la liste, plus la gestion de ses documents (`client:update-documents` :
// ajouter et supprimer un fichier), la lecture des contrats et celle des types de bien. Un
// utilisateur sans `transaction:read` ne charge pas l'onglet Contrats ; sans `property-type:read`, le menu
// « Type de contrat » ne propose que les locations et les ventes.
export async function getClientDetailAbilities(): Promise<ClientDetailAbilities> {
  const { role } = await AccountsServicesImpl.requireUser()
  const granted = role?.permissions ?? []

  return {
    canUpdate: RolesServicesImpl.hasPermission(granted, "client:update"),
    canDelete: RolesServicesImpl.hasPermission(granted, "client:delete"),
    canUpdateDocuments: RolesServicesImpl.hasPermission(
      granted,
      "client:update-documents"
    ),
    canReadContracts: RolesServicesImpl.hasPermission(
      granted,
      "transaction:read"
    ),
    canReadPropertyTypes: RolesServicesImpl.hasPermission(
      granted,
      "property-type:read"
    ),
  }
}
