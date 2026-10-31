import type {
  PropertyCommercialMode,
  UpdatePropertyDto,
} from "@/features/properties/dto/schema"

// Ce que `updatePropertyApi` reçoit : l'id part dans l'URL, le reste dans le corps.
export type UpdatePropertyInput = UpdatePropertyDto & { id: string }

// Ce que les interrupteurs de la liste envoient : un seul champ, avec l'id du bien.
export type TogglePropertyInput = { id: string } & (
  { isOnline: boolean } | { isAvailable: boolean }
)

// Ce que l'utilisateur connecté peut faire sur les biens. Calculé côté serveur (`page.tsx`) :
// les pages masquent les actions refusées, mais c'est l'API qui les refuse vraiment.
export type PropertyAbilities = {
  canCreate: boolean
  canUpdate: boolean
  canDelete: boolean
  // L'interrupteur « Disponible » (et « Rendre disponible / indisponible » de la sélection) :
  // `property:update-availability` **ou** `available-properties:update-availability`, sur les deux pages (cf.
  // `canUpdateAvailability`, `properties.abilities.ts`).
  canUpdateAvailability: boolean
}

// La liste qu'on affiche : la page Biens, ou la page « Biens disponibles » (gestion de la disponibilité), qui est la même
// liste de **tous** les biens sans la colonne « En ligne », sans « ⋮ » ni sélection ni « Ajouter ».
export const PROPERTY_SCOPES = ["all", "available"] as const
export type PropertyScope = (typeof PROPERTY_SCOPES)[number]

// Les deux vues de la liste, telles que l'URL les nomme (`?vue=cartes` ; le tableau est la vue par défaut, il
// n'écrit rien).
export const PROPERTY_VIEWS = ["tableau", "cartes"] as const
export type PropertyView = (typeof PROPERTY_VIEWS)[number]

// Les cinq filtres de la liste, tels que le panneau « Filtres » les édite et que l'URL les porte
// (`null` : pas de filtre). Les noms sont ceux du DTO de liste (`listPropertiesSchema`).
export type PropertyFilters = {
  typeId: string | null
  categoryId: string | null
  commercialMode: PropertyCommercialMode | null
  isAvailable: boolean | null
  isOnline: boolean | null
}

// Le sort d'une photo à l'envoi, dans l'ordre de celles qu'on a envoyées : l'id de son média (celui que la
// création du bien attend), ou la raison du refus (un message à montrer à l'utilisateur).
export type PhotoUploadOutcome =
  { ok: true; mediaId: string } | { ok: false; reason: string }
