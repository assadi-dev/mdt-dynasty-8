import type { ListPropertiesDto } from "@/features/properties/dto/schema"

const COLLECTION = ["properties", "collection"] as const

export const PROPERTIES = {
  // Préfixe de toutes les pages de la liste des biens : l'invalider après une mutation les
  // recharge toutes.
  collection: COLLECTION,
  // Une page de la liste : la clé porte le DTO de liste (objet), TanStack Query le compare en profondeur.
  collectionPage: (query: ListPropertiesDto) =>
    [...COLLECTION, "page", query] as const,
  // La vue cartes lit la même route par pages successives (défilement infini) : une seule clé pour toutes les
  // pages déjà chargées, sous le préfixe `collection` (une mutation la recharge comme le tableau).
  collectionInfinite: (query: ListPropertiesDto) =>
    [...COLLECTION, "infinite", query] as const,
  detail: (id: string) => ["properties", "detail", id] as const,
} as const
