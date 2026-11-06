import type { ManagedFeaturedProperties } from "@/features/featured-properties/dto/schema"

// Ce que l'utilisateur connecté peut faire sur les biens d'exception, calculé côté serveur
// (`services/featured-properties.abilities.ts`) : la page masque les contrôles refusés, l'API refuse vraiment.
export type FeaturedPropertiesAbilities = {
  // Modifier et publier la liste : `manage-property-exceptions:update`.
  canUpdate: boolean
}

// Le brouillon : la liste du serveur, modifiée dans le navigateur jusqu'à « Publier ». Même forme que la lecture du
// back-office, dans l'ordre d'affichage.
export type FeaturedDraft = ManagedFeaturedProperties
export type FeaturedDraftProperty = FeaturedDraft[number]

// Ce que les boutons de la page demandent au brouillon (`featuredDraftReducer`).
export type FeaturedDraftAction =
  | { type: "add"; property: FeaturedDraftProperty }
  | { type: "remove"; id: string }
  | { type: "move"; id: string; offset: number }
  | { type: "reorder"; ids: string[] }

// Les filtres de la liste de choix : `ALL_FILTER` pour « tous ».
export type FeaturedPropertyFilters = {
  categoryId: string
  typeId: string
  search: string
}
