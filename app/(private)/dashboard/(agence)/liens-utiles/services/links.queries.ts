import type { ListLinksDto } from "@/features/links/dto/schema"

const COLLECTION = ["links", "collection"] as const

export const LINKS = {
  // Préfixe de toutes les pages de la liste : l'invalider après une mutation les recharge toutes.
  collection: COLLECTION,
  collectionPage: (query: ListLinksDto) =>
    [...COLLECTION, "page", query] as const,
  detail: (id: string) => ["links", "detail", id] as const,
  // Le statut d'affichage d'un lien dans le navigateur intégré : il dépend de l'adresse du lien,
  // donc se recharge avec lui.
  frame: (id: string) => ["links", "frame", id] as const,
} as const
