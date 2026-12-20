import type { ListDecoratorsDto } from "@/features/decorators/dto/schema"

const COLLECTION = ["decorators", "collection"] as const

export const DECORATORS = {
  // Préfixe de toutes les pages de la liste : l'invalider après une mutation les recharge toutes.
  collection: COLLECTION,
  collectionPage: (query: ListDecoratorsDto) =>
    [...COLLECTION, "page", query] as const,
  detail: (id: string) => ["decorators", "detail", id] as const,
  works: (id: string) => ["decorators", "works", id] as const,
} as const
