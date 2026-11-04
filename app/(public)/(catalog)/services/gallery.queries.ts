import type { GalleryQueryDto } from "@/features/gallery/dto/schema"

// Clés de requête de la section « Explorer par Catégorie ». Une seule lecture, `GET /api/v1/gallery`, qui prend les
// filtres de la barre en paramètres : une clé par combinaison de filtres. `collection` est le préfixe de toutes.
// `GallerySection` précharge la lecture sans filtre (`{}`) sous sa clé, le hook la relit.
const COLLECTION = ["gallery", "collection"] as const

export const GALLERY = {
  collection: COLLECTION,
  collectionPage: (query: GalleryQueryDto) =>
    [...COLLECTION, "page", query] as const,
} as const
