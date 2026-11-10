import type { ListZonesDto } from "@/features/zones/dto/schema"

// Même préfixe que les clés de la page Employés (`employees/services/zones.queries.ts` : la liste de choix
// de l'affectation) : une mutation d'ici l'invalide aussi, la liste de choix se recharge.
const COLLECTION = ["zones", "collection"] as const

export const ZONES = {
  // Préfixe de toutes les lectures de la liste (pages et total) : l'invalider après une mutation
  // les recharge toutes.
  collection: COLLECTION,
  collectionPage: (query: ListZonesDto) =>
    [...COLLECTION, "page", query] as const,
  // Le nombre total de secteurs, affiché sur l'onglet : une requête à part (`pageSize=1`) qui ne bouge
  // pas avec la recherche de la liste.
  count: [...COLLECTION, "count"] as const,
} as const
