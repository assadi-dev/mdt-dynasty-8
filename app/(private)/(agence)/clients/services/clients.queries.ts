import type { ListClientsDto } from "@/features/clients/dto/schema"

const COLLECTION = ["clients", "collection"] as const

export const CLIENTS = {
  // Préfixe de toutes les pages de la liste : l'invalider après une mutation les recharge toutes.
  collection: COLLECTION,
  collectionPage: (query: ListClientsDto) =>
    [...COLLECTION, "page", query] as const,
  detail: (id: string) => ["clients", "detail", id] as const,
} as const
