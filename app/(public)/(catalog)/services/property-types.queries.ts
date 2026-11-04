// Clés de requête des types de biens lus par le catalogue public : la liste des types visibles
// (`GET /api/v1/property-types/visible`). `GallerySection` la précharge sous cette clé, le hook la relit.
export const VISIBLE_PROPERTY_TYPES = {
  collection: ["property-types", "visible"] as const,
} as const
