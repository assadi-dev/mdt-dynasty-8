import type { ListCatalogDecoratorsDto } from "@/features/decorators/dto/schema"

// Clés de requête de la page publique des décorateurs (`GET /api/v1/decorators/catalog`). Racine à part de celle du back-office
// (`DECORATORS`) et de celle du carrousel de l'accueil (`LATEST_DECORATORS`) : ni la même route, ni la même forme.
const COLLECTION = ["catalog-decorators", "collection"] as const

export const CATALOG_DECORATORS = {
  collection: COLLECTION,
  collectionInfinite: (query: Omit<ListCatalogDecoratorsDto, "page">) =>
    [...COLLECTION, "infinite", query] as const,
  // La fiche d'un décorateur (la fenêtre de sa carte), à part de la liste : une autre route, une autre forme.
  detail: (id: string) => ["catalog-decorators", "detail", id] as const,
} as const
