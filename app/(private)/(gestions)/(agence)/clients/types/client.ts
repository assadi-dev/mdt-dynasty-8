import type { UpdateClientDto } from "@/features/clients/dto/schema"

// Ce que `updateClientApi` reçoit : l'id part dans l'URL, le reste dans le corps.
export type UpdateClientInput = UpdateClientDto & { id: string }

// Ce que l'utilisateur connecté peut faire sur les clients. Calculé côté serveur (`page.tsx`) :
// la page masque les actions refusées, mais c'est l'API qui les refuse vraiment.
export type ClientAbilities = {
  canCreate: boolean
  canUpdate: boolean
  canDelete: boolean
}
