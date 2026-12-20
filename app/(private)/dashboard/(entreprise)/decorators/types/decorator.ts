// Ce que l'utilisateur connecté peut faire sur les décorateurs, calculé côté serveur
// (`services/decorators.abilities.ts`) : la page masque les boutons refusés, l'API refuse vraiment.
export type DecoratorAbilities = {
  // Ajouter un décorateur : `decorator:create`.
  canCreate: boolean
  // Modifier la fiche : `decorator:update`.
  canUpdate: boolean
  // Changer ou retirer la photo : `decorator:update-photo`.
  canUpdatePhoto: boolean
  // Supprimer un décorateur : `decorator:delete`.
  canDelete: boolean
  // Voir ses réalisations (colonne et fiche) : `decorator:read`.
  canViewWorks: boolean
  // Ajouter, retirer et ordonner ses réalisations : `decorator:update-works`.
  canUpdateWorks: boolean
}
