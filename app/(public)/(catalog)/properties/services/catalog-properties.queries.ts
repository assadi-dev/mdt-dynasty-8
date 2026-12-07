import type { ListCatalogPropertiesDto } from "@/features/properties/dto/schema"

// Clés de requête du catalogue public (`GET /api/v1/properties/catalog`). Racine à part de celle des biens du
// back-office (`PROPERTIES`) : ce n'est ni la même route, ni la même forme. `collection` est le préfixe de toutes les
// listes ; chaque combinaison de recherche, filtres et tri a sa liste infinie (`collectionInfinite`), sans `page` (c'est
// le paramètre de page de la requête infinie), mais avec la page de départ : partir de la page 3 est une autre liste.
// `page.tsx` la précharge sous cette clé, le hook la relit.
const COLLECTION = ["catalog-properties", "collection"] as const

export const CATALOG_PROPERTIES = {
  collection: COLLECTION,
  collectionInfinite: (
    query: Omit<ListCatalogPropertiesDto, "page">,
    startPage = 1
  ) => [...COLLECTION, "infinite", query, startPage] as const,
} as const
