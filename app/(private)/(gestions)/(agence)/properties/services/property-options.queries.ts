import type { ListPropertyTypesDto } from "@/features/property-types/dto/schema"

const TYPES_COLLECTION = ["property-types", "collection"] as const

// La liste de choix du formulaire d'un bien : les types de propriété.
export const PROPERTY_TYPES = {
  collection: TYPES_COLLECTION,
  collectionPage: (query: ListPropertyTypesDto) =>
    [...TYPES_COLLECTION, "page", query] as const,
} as const
