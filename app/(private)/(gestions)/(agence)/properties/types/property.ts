import type { UpdatePropertyDto } from "@/features/properties/dto/schema"

// Ce que `updatePropertyApi` reçoit : l'id part dans l'URL, le reste dans le corps.
export type UpdatePropertyInput = UpdatePropertyDto & { id: string }

// Ce que l'utilisateur connecté peut faire sur les biens. Calculé côté serveur (`page.tsx`) :
// les pages masquent les actions refusées, mais c'est l'API qui les refuse vraiment.
export type PropertyAbilities = {
  canCreate: boolean
  canUpdate: boolean
  canDelete: boolean
}
