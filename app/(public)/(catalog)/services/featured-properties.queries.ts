// Clés de requête de la section « Nos Biens d'Exception ». Une seule lecture : la liste ordonnée des cinq biens
// (`GET /api/v1/featured-properties`). `page.tsx` la précharge sous cette clé, le hook la relit.
export const FEATURED_PROPERTIES = {
  collection: ["featured-properties", "collection"] as const,
} as const
