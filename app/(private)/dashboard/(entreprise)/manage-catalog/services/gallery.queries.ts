// Clés de requête de la galerie du back-office. Deux lectures : la galerie (`GET /api/v1/gallery/manage`) et les choix
// de la page (`GET /api/v1/gallery/options`). La section publique de l'accueil a ses propres clés (`GALLERY`, dans
// `app/(public)/(catalog)`) : publier ne les touche pas.
export const MANAGED_GALLERY = {
  collection: ["managed-gallery", "collection"] as const,
  options: ["managed-gallery", "options"] as const,
} as const
