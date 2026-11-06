// Ce que l'utilisateur connecté peut faire sur les biens d'exception, calculé côté serveur
// (`services/featured-properties.abilities.ts`) : la page masque les contrôles refusés, l'API refuse vraiment.
export type FeaturedPropertiesAbilities = {
  // Modifier et publier la liste : `manage-property-exceptions:update`.
  canUpdate: boolean
}
