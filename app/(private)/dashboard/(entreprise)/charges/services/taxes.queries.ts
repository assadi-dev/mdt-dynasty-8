import type { ListTaxesDto } from "@/features/taxes/dto/schema"

const COLLECTION = ["taxes", "collection"] as const

export const TAXES = {
  // Préfixe de toutes les lectures de la liste (pages et total) : l'invalider après une mutation
  // les recharge toutes.
  collection: COLLECTION,
  collectionPage: (query: ListTaxesDto) =>
    [...COLLECTION, "page", query] as const,
  // Le nombre total de taxes, affiché sur l'onglet : une requête à part (`pageSize=1`) qui ne bouge
  // pas avec la recherche de la liste.
  count: [...COLLECTION, "count"] as const,
} as const
