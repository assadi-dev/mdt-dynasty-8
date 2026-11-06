// Clés de requête des biens d'exception du back-office. Deux lectures : la liste (`GET /api/v1/featured-properties/manage`)
// et les choix de la page (`GET /api/v1/featured-properties/options`). La section publique de l'accueil a ses propres clés
// (`FEATURED_PROPERTIES`, dans `app/(public)/(catalog)`) : publier ne les touche pas.
export const MANAGED_FEATURED_PROPERTIES = {
  collection: ["managed-featured-properties", "collection"] as const,
  options: ["managed-featured-properties", "options"] as const,
} as const
