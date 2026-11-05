// Les deux onglets de la page : les types de biens et leurs catégories. L'onglet vit dans l'URL
// (`?view=categories`) ; les types sont l'onglet par défaut.
export const CLASSIFICATION_VIEWS = ["types", "categories"] as const
export type ClassificationView = (typeof CLASSIFICATION_VIEWS)[number]

// Ce que l'utilisateur connecté peut faire sur une ressource, calculé côté serveur
// (`services/classification.abilities.ts`) : la page masque les boutons refusés, l'API refuse vraiment.
export type ResourceAbilities = {
  canRead: boolean
  canCreate: boolean
  canUpdate: boolean
  canDelete: boolean
}

// Les types (`property-type:*`) et les catégories (`property-category:*`) ont chacun leurs droits.
export type ClassificationAbilities = {
  type: ResourceAbilities
  category: ResourceAbilities
}
