import { AccountsServicesImpl } from "@/features/accounts/services"
import type { Permission } from "@/features/roles/entities/permissions"
import { RolesServicesImpl } from "@/features/roles/services"

import type { ClassificationAbilities } from "../types/classification"

// Ce que l'utilisateur connecté peut faire sur les types et les catégories de biens. Serveur seulement
// (session et rôle) : seul `page.tsx` l'importe, jamais un composant client. La page masque les boutons
// refusés ; c'est l'API qui refuse vraiment.
//
// Consulter la page demande `manage-property-types-and-categories:read` **et** le droit de lire la liste
// de l'onglet (`property-type:read` ou `property-category:read`) ; sans le premier, la page est
// « Accès restreint » et ne fait aucune requête. Ajouter, modifier et supprimer ne dépendent que des droits
// de la ressource (`property-type:*`, `property-category:*`), les mêmes que ceux de l'API.
export async function getClassificationAbilities(): Promise<ClassificationAbilities> {
  const { role } = await AccountsServicesImpl.requireUser()
  const granted = role?.permissions ?? []
  const can = (permission: Permission) =>
    RolesServicesImpl.hasPermission(granted, permission)
  const canOpenPage = can("manage-property-types-and-categories:read")

  return {
    type: {
      canRead: canOpenPage && can("property-type:read"),
      canCreate: can("property-type:create"),
      canUpdate: can("property-type:update"),
      canDelete: can("property-type:delete"),
    },
    category: {
      canRead: canOpenPage && can("property-category:read"),
      canCreate: can("property-category:create"),
      canUpdate: can("property-category:update"),
      canDelete: can("property-category:delete"),
    },
  }
}
