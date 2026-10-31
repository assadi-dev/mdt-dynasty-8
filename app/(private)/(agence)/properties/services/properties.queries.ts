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
  // La liste de la page « Biens disponibles » : sous le même préfixe `collection`, donc rechargée par les mêmes
  // mutations (un interrupteur « Disponible » met le bien à jour dans les deux listes).
  availablePage: (query: ListPropertiesDto) =>
    [...COLLECTION, "available", "page", query] as const,
  availableInfinite: (query: ListPropertiesDto) =>
    [...COLLECTION, "available", "infinite", query] as const,
  // La liste de choix du formulaire d'une location / vente : sous le préfixe `collection`, donc rechargée par les
  // mêmes mutations (mettre un bien en ligne ou hors ligne la change).
  options: [...COLLECTION, "options"] as const,
  detail: (id: string) => ["properties", "detail", id] as const,
} as const
