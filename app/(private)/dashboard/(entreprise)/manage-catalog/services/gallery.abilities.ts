import { AccountsServicesImpl } from "@/features/accounts/services"
import { RolesServicesImpl } from "@/features/roles/services"

import type { GalleryAbilities } from "../types/gallery"

// Ce que l'utilisateur connecté peut faire sur la galerie. Serveur seulement (session et rôle) : seul `page.tsx`
// l'importe, jamais un composant client. La page masque les contrôles refusés ; c'est l'API qui refuse vraiment.
export async function getGalleryAbilities(): Promise<GalleryAbilities> {
  const { role } = await AccountsServicesImpl.requireUser()
  const granted = role?.permissions ?? []

  return {
    canUpdate: RolesServicesImpl.hasPermission(
      granted,
      "manage-catalog:update"
    ),
  }
}
