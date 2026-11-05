// Textes de la page Types et catégories communs à ses deux onglets (types et catégories de biens), hors
// titre et description de page (ils viennent de `APP_PAGES`). Ceux de chaque onglet :
// `constants/property-type.ts`, `constants/property-category.ts`.

export const PROPERTY_CLASSIFICATION = {
  tabs: {
    label: "Types et catégories de biens",
    types: "Types",
    categories: "Catégories",
  },
  // L'utilisateur n'a le droit de lire ni les types ni les catégories.
  noAccess: {
    title: "Accès restreint",
    description: "Vous n'avez pas accès aux types ni aux catégories de biens.",
  },
} as const
