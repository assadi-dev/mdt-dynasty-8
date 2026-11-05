import type { ListPropertyCategoriesDto } from "@/features/property-categories/dto/schema"
import type { ListPropertyTypesDto } from "@/features/property-types/dto/schema"

const TYPES_COLLECTION = ["property-types", "collection"] as const
const CATEGORIES_COLLECTION = ["property-categories", "collection"] as const

// Les listes de choix du formulaire d'un bien : les types de propriété, puis les catégories. La page
// « Types et catégories » (`/dashboard/property-types-and-categories`) lit les mêmes clés et les invalide
// après une écriture : les listes de choix des formulaires se rechargent avec elle.
export const PROPERTY_TYPES = {
  collection: TYPES_COLLECTION,
  collectionPage: (query: ListPropertyTypesDto) =>
    [...TYPES_COLLECTION, "page", query] as const,
  // Le nombre total de types, affiché sur l'onglet de la page de gestion : une requête à part
  // (`pageSize=1`) qui ne bouge pas avec la recherche de la liste.
  count: [...TYPES_COLLECTION, "count"] as const,
} as const

export const PROPERTY_CATEGORIES = {
  collection: CATEGORIES_COLLECTION,
  collectionPage: (query: ListPropertyCategoriesDto) =>
    [...CATEGORIES_COLLECTION, "page", query] as const,
  count: [...CATEGORIES_COLLECTION, "count"] as const,
} as const
