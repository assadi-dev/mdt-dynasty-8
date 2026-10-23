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

// Le sort d'une photo à l'envoi, dans l'ordre de celles qu'on a envoyées : l'id de son média (celui que la
// création du bien attend), ou la raison du refus (un message à montrer à l'utilisateur).
export type PhotoUploadOutcome =
  { ok: true; mediaId: string } | { ok: false; reason: string }
