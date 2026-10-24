import type { ListTransactionTypesDto } from "@/features/transaction-types/dto/schema"

const COLLECTION = ["margins", "collection"] as const

export const MARGINS = {
  // Préfixe de toutes les lectures de la liste (pages et total) : l'invalider après une mutation
  // les recharge toutes.
  collection: COLLECTION,
  collectionPage: (query: ListTransactionTypesDto) =>
    [...COLLECTION, "page", query] as const,
  // Le nombre total de marges, affiché sur l'onglet : une requête à part (`pageSize=1`) qui ne
  // bouge pas avec la recherche ni les filtres de la liste.
  count: [...COLLECTION, "count"] as const,
} as const
