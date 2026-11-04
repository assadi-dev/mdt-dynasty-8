// Clés de requête de la section « Explorer par Catégorie ». Une seule lecture : la liste des catégories avec leurs biens
// (`GET /api/v1/gallery`). `GallerySection` la précharge sous cette clé, le hook la relit.
export const GALLERY = {
  collection: ["gallery", "collection"] as const,
} as const
