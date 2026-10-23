import type { UpdateLinkDto } from "@/features/links/dto/schema"

// Ce que `updateLinkApi` reçoit : l'id part dans l'URL, le reste dans le corps.
export type UpdateLinkInput = UpdateLinkDto & { id: string }

// Ce que l'utilisateur connecté peut faire sur les liens. Calculé côté serveur (`page.tsx`) : la
// page masque les actions refusées, mais c'est l'API qui les refuse vraiment. `canPublish` : rendre
// un lien public, et gérer les liens publics (les modifier, les supprimer).
export type LinkAbilities = {
  canCreate: boolean
  canUpdate: boolean
  canDelete: boolean
  canPublish: boolean
  // Le rôle de l'utilisateur est le rôle système (Admin) : il peut cocher et supprimer tous les liens de
  // l'agence avec la sélection, pas seulement les siens.
  isSystem: boolean
}
