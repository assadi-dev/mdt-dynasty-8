import type { ListPropertyCategoriesDto } from "@/features/property-categories/dto/schema"
import type { ListPropertyTypesDto } from "@/features/property-types/dto/schema"

const TYPES_COLLECTION = ["property-types", "collection"] as const
const CATEGORIES_COLLECTION = ["property-categories", "collection"] as const

// Les listes de choix du formulaire d'un bien : les types de propriété, puis les catégories.
export const PROPERTY_TYPES = {
  collection: TYPES_COLLECTION,
  collectionPage: (query: ListPropertyTypesDto) =>
    [...TYPES_COLLECTION, "page", query] as const,
} as const

export const PROPERTY_CATEGORIES = {
  collection: CATEGORIES_COLLECTION,
  collectionPage: (query: ListPropertyCategoriesDto) =>
    [...CATEGORIES_COLLECTION, "page", query] as const,
} as const
