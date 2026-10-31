import type { ListSaleLocationsDto } from "@/features/sale-locations/dto/schema"

const COLLECTION = ["sale-locations", "collection"] as const

export const SALE_LOCATIONS = {
  // Préfixe de toutes les lectures de la liste : l'invalider après une mutation les recharge toutes.
  collection: COLLECTION,
  collectionPage: (query: ListSaleLocationsDto) =>
    [...COLLECTION, "page", query] as const,
} as const
