// Clés de requête des catégories de biens lues par le catalogue public : la liste des catégories visibles
// (`GET /api/v1/property-categories/visible`). `GallerySection` la précharge sous cette clé, le hook la relit.
export const VISIBLE_PROPERTY_CATEGORIES = {
  collection: ["property-categories", "visible"] as const,
} as const
