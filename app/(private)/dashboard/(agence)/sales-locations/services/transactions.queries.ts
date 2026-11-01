import type { ListTransactionsDto } from "@/features/transactions/dto/schema"

const COLLECTION = ["transactions", "collection"] as const

export const TRANSACTIONS = {
  // Préfixe de toutes les lectures de la liste : l'invalider après une mutation les recharge toutes.
  collection: COLLECTION,
  collectionPage: (query: ListTransactionsDto) =>
    [...COLLECTION, "page", query] as const,
} as const
